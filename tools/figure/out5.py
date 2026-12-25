import os
from PIL import Image, ImageDraw, ImageFont
from paths import OUT
os.chdir(OUT)
def op(n):
    i=Image.open(n).convert('RGBA'); b=Image.new('RGB',i.size,'white'); b.paste(i,(0,0),i); return b
font=ImageFont.truetype('arial.ttf',22)
frames=[]
for i in range(15):
    s=Image.new('RGB',(860,860),'white'); d=ImageDraw.Draw(s)
    for row,(S,label) in enumerate((('M','männlich'),('F','weiblich'))):
        s.paste(op(f'f/{S}_gs{i:02d}.png'),(0,row*430)); s.paste(op(f'f/{S}_gl{i:02d}.png'),(430,row*430)); d.text((14,row*430+10),label,fill='#111',font=font)
    frames.append(s)
seq=frames+frames[-2:0:-1]
big=Image.new('RGB',(860,2580),'white'); [big.paste(frames[k],(0,n*860)) for n,k in enumerate((0,7,14))]
pal=big.quantize(255,method=Image.MEDIANCUT)
q=[f.quantize(palette=pal,dither=Image.NONE) for f in seq]
dur=[80]*len(q); dur[0]=500; dur[14]=500
q[0].save('bewegungen.gif',save_all=True,append_images=q[1:],duration=dur,loop=0)
m=Image.new('RGB',(1720,860),'white'); m.paste(frames[7],(0,0)); m.paste(frames[14],(860,0)); m.save('mid.png')
