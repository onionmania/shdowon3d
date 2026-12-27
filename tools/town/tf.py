import json,math
S=1.123; Z=(-.7888,-.6147); X=(.6147,-.7888)
def tf(p): dx,dy=p[0]-93,p[1]+15; return (56+S*(dx*X[0]+dy*X[1]), -80+S*(dx*Z[0]+dy*Z[1]))
def inv(q): a,b=(q[0]-56)/S,(q[1]+80)/S; return (93+a*X[0]+b*Z[0], -15+a*X[1]+b*Z[1])
def ll(p): return (37.44+p[1]/110985,126.7777+p[0]/88390)
