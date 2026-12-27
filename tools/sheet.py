from PIL import Image; import sys
O=sys.argv[1]; S=sys.argv[2].split(','); W=Image.new('RGB',(1800,600*len(S)))
for s,st in enumerate(S):
  for r,c in enumerate('wb'):
    for i,k in enumerate('pnbrqk'):
        y=(s*2+r)*300; W.paste((206,170,124) if (r+i)%2 else (112,72,44),(i*300,y,i*300+300,y+300))
        im=Image.open(f'{O}/{st}_{c}{k}.png'); W.paste(im,(i*300,y),im)
W.save(O+'/sheet.png')
