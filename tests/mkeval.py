# builds tests/eval.html: the detection code from src/ with the synthetic gym generator, for the field tests
import re,os
T=os.path.dirname(os.path.abspath(__file__));S=os.path.join(T,'..','src')
rd=lambda p:open(os.path.join(S,p)).read()
a1=rd('a1.js');cm=re.search(r'^const CM=.*$',a1,re.M).group(0)
i=a1.index('function courtLines(');j=a1.index('\n}\n',i)+3
v5=rd('v5.js');k=v5.index('function fieldModel(')
js='\n'.join([cm,a1[i:j],rd('v1.js'),rd('v2.js'),v5,'const VD=VDETECT(VM),VF=VFIELD(VM,VD),FM=fieldModel(),CL=courtLines(2);',
 open(os.path.join(T,'cam.js')).read(),open(os.path.join(T,'synth.js')).read(),open(os.path.join(T,'metric.js')).read(),open(os.path.join(T,'cases.js')).read()])
open(os.path.join(T,'eval.html'),'w').write('<!DOCTYPE html><html><body><script>\n'+js+'\n</script></body></html>')
print('eval.html',len(js))
