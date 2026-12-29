import os, numpy as np; HERE=os.path.dirname(os.path.abspath(__file__)); from PIL import Image; import cv2
z=np.load(HERE+'/beach/bed.npz'); zb,zs,wall=z['zb'],z['zs'],z['wall']; lo,hi=-2.0,0.; zb=np.maximum(zb,-1.78+.02*np.sin(np.arange(512)*.05)[None,:])
q=np.clip((zb-lo)/(hi-lo),0,1)*65535; q=q.round().astype(np.uint32); im=np.stack([(q>>8),(q&255),np.where(wall,255,np.where(zb>zs+.004,120,0))],-1).astype(np.uint8); Image.fromarray(im).save(HERE+'/../../assets/open/beach-bed.webp',lossless=True,method=6)
b=np.array(Image.open(HERE+'/../../assets/open/beach-bed.webp').convert('RGB')); assert (b==im).all(); import os; print(os.path.getsize(HERE+'/../../assets/open/beach-bed.webp')//1024,'KB',zb.min(),zb.max())
