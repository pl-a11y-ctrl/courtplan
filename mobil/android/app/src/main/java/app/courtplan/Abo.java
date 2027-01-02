package app.courtplan;

import androidx.annotation.NonNull;
import com.android.billingclient.api.AcknowledgePurchaseParams;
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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The subscription at Google Play (src/k1.js calls it): prices, buying, and what was bought before. For „Auf
 * allen Geräten“ it only hands over the receipt: whether it counts is decided by the server, which also confirms it to Google.
 */
@CapacitorPlugin(name = "Abo")
public class Abo extends Plugin {

    /** On all devices: with an account, the server decides. */
    private static final String PLUS = "courtplan_plus";
    /** On this device only: no account, no server, so the app itself asks Google and confirms the purchase. */
    private static final String LOCAL = "courtplan_lokal";

    private BillingClient client;
    private Map<String, ProductDetails> products = new HashMap<>();
    private String wanted = PLUS;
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

    /** Asks Google for both subscriptions. One that is not set up in the Play Console is simply missing. */
    private void withProducts(PluginCall call, Runnable work) {
        connected(call, () -> {
            List<QueryProductDetailsParams.Product> wanted = new ArrayList<>();
            for (String id : List.of(PLUS, LOCAL)) wanted.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(ProductType.SUBS).build());
            client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(wanted).build(), (result, found) -> {
                if (result.getResponseCode() != BillingResponseCode.OK || found.getProductDetailsList().isEmpty()) {
                    call.reject("play", String.valueOf(result.getResponseCode()));
                    return;
                }
                Map<String, ProductDetails> all = new HashMap<>();
                for (ProductDetails d : found.getProductDetailsList()) all.put(d.getProductId(), d);
                products = all;
                work.run();
            });
        });
    }

    /** What this Google account has paid for. */
    private interface Owned {
        void with(List<Purchase> purchases);
    }

    private void withPurchases(PluginCall call, Owned work) {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.SUBS).build(), (result, purchases) -> {
            if (result.getResponseCode() != BillingResponseCode.OK) {
                call.reject("play", String.valueOf(result.getResponseCode()));
                return;
            }
            List<Purchase> paid = new ArrayList<>();
            for (Purchase p : purchases) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED && !p.isSuspended()) paid.add(p);
            work.with(paid);
        });
    }

    /** Nobody else confirms the purchase without an account. Left out, Google gives the money back after three days. */
    private void confirm(Purchase p) {
        if (p.isAcknowledged()) return;
        client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> {});
    }

    /** The offer for a plan: the one with free days when Google shows it to this person, else the plain one. */
    private SubscriptionOfferDetails offer(ProductDetails product, String basePlan) {
        SubscriptionOfferDetails best = null;
        if (product == null || product.getSubscriptionOfferDetails() == null) return null;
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
        withProducts(call, () -> {
            JSArray list = new JSArray();
            for (String id : List.of(PLUS, LOCAL)) {
                for (String p : List.of("jahr", "monat")) {
                    SubscriptionOfferDetails o = offer(products.get(id), p);
                    if (o == null) continue;
                    List<PricingPhase> phases = o.getPricingPhases().getPricingPhaseList();
                    PricingPhase last = phases.get(phases.size() - 1);
                    JSObject x = new JSObject();
                    x.put("art", LOCAL.equals(id) ? "lokal" : "alle");
                    x.put("plan", p);
                    x.put("preis", last.getFormattedPrice());
                    x.put("betrag", last.getPriceAmountMicros() / 1e6);
                    x.put("waehrung", last.getPriceCurrencyCode());
                    x.put("probe", freeDays(o));
                    list.put(x);
                }
            }
            call.resolve(new JSObject().put("plaene", list));
        });
    }

    /** art: „lokal“ or „alle“. Who has the other one already changes over: Google ends it and credits what is left of it. */
    @PluginMethod
    public void kaufen(PluginCall call) {
        String id = "lokal".equals(call.getString("art")) ? LOCAL : PLUS;
        withProducts(call, () -> withPurchases(call, owned -> getActivity().runOnUiThread(() -> {
            ProductDetails product = products.get(id);
            SubscriptionOfferDetails o = offer(product, call.getString("plan", ""));
            if (o == null || buying != null) {
                call.reject("play", "angebot");
                return;
            }
            buying = call;
            wanted = id;
            BillingFlowParams.Builder flow = BillingFlowParams.newBuilder();
            BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product).setOfferToken(o.getOfferToken());
            if (PLUS.equals(id)) flow.setObfuscatedAccountId(call.getString("konto", ""));
            for (Purchase p : owned) {
                String other = LOCAL.equals(id) ? PLUS : LOCAL;
                if (!p.getProducts().contains(other)) continue;
                flow.setSubscriptionUpdateParams(BillingFlowParams.SubscriptionUpdateParams.newBuilder().setOldPurchaseToken(p.getPurchaseToken()).build());
                item.setSubscriptionProductReplacementParams(BillingFlowParams.ProductDetailsParams.SubscriptionProductReplacementParams.newBuilder()
                    .setOldProductId(other)
                    .setReplacementMode(BillingFlowParams.ProductDetailsParams.SubscriptionProductReplacementParams.ReplacementMode.WITH_TIME_PRORATION)
                    .build());
                break;
            }
            flow.setProductDetailsParamsList(List.of(item.build()));
            BillingResult r = client.launchBillingFlow(getActivity(), flow.build());
            if (r.getResponseCode() != BillingResponseCode.OK) bought(r, null);
        })));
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
                if (!p.getProducts().contains(wanted)) continue;
                boolean paid = p.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
                if (paid && LOCAL.equals(wanted)) confirm(p);
                call.resolve(new JSObject().put("stand", paid ? "gekauft" : "offen").put("token", p.getPurchaseToken()));
                return;
            }
        }
        call.reject("play", String.valueOf(code));
    }

    /** token: receipts for the server. lokal: whether the subscription without an account runs, and whether it goes on. */
    @PluginMethod
    public void kaeufe(PluginCall call) {
        connected(call, () -> withPurchases(call, owned -> {
            List<String> tokens = new ArrayList<>();
            JSObject answer = new JSObject();
            for (Purchase p : owned) {
                if (p.getProducts().contains(PLUS)) tokens.add(p.getPurchaseToken());
                if (p.getProducts().contains(LOCAL)) {
                    confirm(p);
                    answer.put("lokal", new JSObject().put("weiter", p.isAutoRenewing()));
                }
            }
            call.resolve(answer.put("token", new JSArray(tokens)));
        }));
    }
}
