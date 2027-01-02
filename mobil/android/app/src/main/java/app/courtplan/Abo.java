package app.courtplan;

import androidx.annotation.NonNull;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.ProductDetails.PricingPhase;
import com.android.billingclient.api.ProductDetails.SubscriptionOfferDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The subscription at Google Play (src/k1.js calls it): prices, buying, and what was bought before. It only hands over the
 * receipt; whether a subscription counts is decided by the server, which also confirms the purchase to Google.
 */
@CapacitorPlugin(name = "Abo")
public class Abo extends Plugin {

    private static final String PRODUCT = "courtplan_plus";

    private BillingClient client;
    private ProductDetails product;
    private PluginCall buying;

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
            .setListener(this::bought)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
    }

    @Override
    protected void handleOnDestroy() {
        client.endConnection();
    }

    /** Runs the work once Google Play answers, or tells the page that it does not. */
    private void connected(PluginCall call, Runnable work) {
        if (client.isReady()) {
            work.run();
            return;
        }
        client.startConnection(new BillingClientStateListener() {
            private boolean done = false;

            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                if (done) return;
                done = true;
                if (result.getResponseCode() == BillingResponseCode.OK) work.run();
                else call.reject("play", String.valueOf(result.getResponseCode()));
            }

            @Override
            public void onBillingServiceDisconnected() {
                if (done) return;
                done = true;
                call.reject("play", "getrennt");
            }
        });
    }

    private void withProduct(PluginCall call, Runnable work) {
        connected(call, () -> {
            QueryProductDetailsParams ask = QueryProductDetailsParams.newBuilder()
                .setProductList(List.of(QueryProductDetailsParams.Product.newBuilder().setProductId(PRODUCT).setProductType(ProductType.SUBS).build()))
                .build();
            client.queryProductDetailsAsync(ask, (result, found) -> {
                if (result.getResponseCode() != BillingResponseCode.OK || found.getProductDetailsList().isEmpty()) {
                    call.reject("play", String.valueOf(result.getResponseCode()));
                    return;
                }
                product = found.getProductDetailsList().get(0);
                work.run();
            });
        });
    }

    /** The offer for a plan: the one with free days when Google shows it to this person, else the plain one. */
    private SubscriptionOfferDetails offer(String basePlan) {
        SubscriptionOfferDetails best = null;
        if (product.getSubscriptionOfferDetails() == null) return null;
        for (SubscriptionOfferDetails o : product.getSubscriptionOfferDetails()) {
            if (!o.getBasePlanId().equals(basePlan)) continue;
            if (best == null || freeDays(o) > freeDays(best)) best = o;
        }
        return best;
    }

    private static int freeDays(SubscriptionOfferDetails o) {
        PricingPhase first = o.getPricingPhases().getPricingPhaseList().get(0);
        return first.getPriceAmountMicros() == 0 ? days(first.getBillingPeriod()) : 0;
    }

    static int days(String period) {
        Matcher m = Pattern.compile("(\\d+)([DWMY])").matcher(period);
        int n = 0;
        while (m.find()) n += Integer.parseInt(m.group(1)) * ("D".equals(m.group(2)) ? 1 : "W".equals(m.group(2)) ? 7 : "M".equals(m.group(2)) ? 30 : 365);
        return n;
    }

    @PluginMethod
    public void preise(PluginCall call) {
        withProduct(call, () -> {
            JSArray list = new JSArray();
            for (String p : new String[] { "jahr", "monat" }) {
                SubscriptionOfferDetails o = offer(p);
                if (o == null) continue;
                List<PricingPhase> phases = o.getPricingPhases().getPricingPhaseList();
                PricingPhase last = phases.get(phases.size() - 1);
                JSObject x = new JSObject();
                x.put("plan", p);
                x.put("preis", last.getFormattedPrice());
                x.put("betrag", last.getPriceAmountMicros() / 1e6);
                x.put("waehrung", last.getPriceCurrencyCode());
                x.put("probe", freeDays(o));
                list.put(x);
            }
            call.resolve(new JSObject().put("plaene", list));
        });
    }

    @PluginMethod
    public void kaufen(PluginCall call) {
        withProduct(call, () -> getActivity().runOnUiThread(() -> {
            SubscriptionOfferDetails o = offer(call.getString("plan", ""));
            if (o == null || buying != null) {
                call.reject("play", "angebot");
                return;
            }
            buying = call;
            BillingFlowParams flow = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(List.of(
                    BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product).setOfferToken(o.getOfferToken()).build()))
                .setObfuscatedAccountId(call.getString("konto", ""))
                .build();
            BillingResult r = client.launchBillingFlow(getActivity(), flow);
            if (r.getResponseCode() != BillingResponseCode.OK) bought(r, null);
        }));
    }

    private synchronized void bought(BillingResult result, List<Purchase> purchases) {
        PluginCall call = buying;
        buying = null;
        if (call == null) return;
        int code = result.getResponseCode();
        if (code == BillingResponseCode.USER_CANCELED) {
            call.resolve(new JSObject().put("stand", "zu"));
            return;
        }
        if (code == BillingResponseCode.OK && purchases != null) {
            for (Purchase p : purchases) {
                if (!p.getProducts().contains(PRODUCT)) continue;
                boolean paid = p.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
                call.resolve(new JSObject().put("stand", paid ? "gekauft" : "offen").put("token", p.getPurchaseToken()));
                return;
            }
        }
        call.reject("play", String.valueOf(code));
    }

    @PluginMethod
    public void kaeufe(PluginCall call) {
        connected(call, () ->
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.SUBS).build(), (result, purchases) -> {
                if (result.getResponseCode() != BillingResponseCode.OK) {
                    call.reject("play", String.valueOf(result.getResponseCode()));
                    return;
                }
                List<String> tokens = new ArrayList<>();
                for (Purchase p : purchases) {
                    if (p.getProducts().contains(PRODUCT) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) tokens.add(p.getPurchaseToken());
                }
                call.resolve(new JSObject().put("token", new JSArray(tokens)));
            }));
    }
}
