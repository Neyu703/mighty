import json,os,sys
from paths import OUT
os.chdir(OUT)
S=sys.argv[1]; st=lambda a,p,s:f'still({json.dumps(p)},{json.dumps(s)},{a},460,900)'
json.dump([[f'{S}_front',st(22,['chest'],['shoulders','triceps'])],[f'{S}_back',st(180,['lats'],['biceps','upperBack','traps'])],[f'{S}_sq',f'draw("squat",1,560)'],[f'{S}_lp',f'draw("latpulldown",1,560,{{cam:[2.6,1.5,2.4],look:[0,1.1,0],fov:34}})']],open(f'j5_{S}.json','w'))
