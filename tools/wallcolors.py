import re,sys,os; from PIL import Image
p='/home/user/magna/app/css/app.css'; s=open(p).read()
for f in sorted(os.listdir('/home/user/magna/app/assets/opp')):
    im=Image.open('/home/user/magna/app/assets/opp/'+f).convert('RGB'); w,h=im.size; c=im.crop((int(w*.90),int(h*.30),w,int(h*.55))).resize((1,1),Image.BOX).getpixel((0,0)); s=re.sub(r'(--w-%s:)#[0-9a-f]+'%f[:-5],r'\g<1>#%02x%02x%02x'%c,s)
open(p,'w').write(s)
