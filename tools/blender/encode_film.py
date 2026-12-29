import os,subprocess,sys,shutil
from PIL import Image
src=sys.argv[1]; S=f'{src}/'; A='../../assets/film/'; T='labels.json'
n=len([f for f in os.listdir(S) if f.endswith('.png')]); w=Image.open(S+'0000.png').width; print(n,'frames',w)
for out,W,crf in (('apart.mp4',w,20),('apart-s.mp4',min(w,1280),23)):
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','25','-i',S+'%04d.png','-vf',f'scale={W}:-2:flags=lanczos,noise=c0s=5:c0f=t+u,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:v','libx264','-profile:v','high','-g','1','-bf','0','-crf',str(crf),'-preset','slow','-movflags','+faststart',A+out],check=True); print(out,os.path.getsize(A+out)//1024,'KB')
if os.path.exists(T): shutil.copy(T,A+'apart.json')
