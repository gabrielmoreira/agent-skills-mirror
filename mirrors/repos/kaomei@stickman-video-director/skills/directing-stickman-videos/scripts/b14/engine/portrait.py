"""Portrait composition in camera space, before vector rasterization."""
from motion42 import MOTIONS, sample
from people42 import motion_anchor, world
from pen import ease


def reframe(q, f, x, y, z):
    center, v, d, b = q.focus, q.view, q.d, f-q.cue
    if v in MOTIONS:
        lead = sample(v, q.role, f, q.n, d, motion_anchor(q))
        center = max(48, min(432, lead.x + d * (28 if q.friend else 10)))
    elif v == 'fetch':
        center = world(q, 368 - 119 * ease(b, -23, -5) - 88 * ease(b, 5, 27))
    elif center == 240:
        if v in ('face','look','reaction','turn','sleep','rest','shock','glass','listen'):
            center = q.x if q.x is not None else world(q, 191 if q.prop or q.animal or q.friend else (196,223,261)[q.seed%3])
        elif v in ('throw','toss'):
            center = world(q, 127 + 227*ease(b,0,16 if v=='throw' else 21))
        elif v in ('stairs','down'):
            center = world(q, 130 + 196*ease(f,0,q.n-1))
        elif v in ('bridge','push','tow'):
            origin, height, size, offset = {'bridge':(282,162,1.02,8),'push':(240,209,1.35,36),'tow':(346,209,1.35,-36)}[v]
            center = sample('walk',q.role,f,q.n,d,world(q,origin),height,size).x + d*offset
        elif v == 'current' and q.state == 'normal':
            center = world(q, 100 + 280*ease(q.u,.25,.75))
        else:
            center = world(q, {'show':211, 'point':198, 'light':202, 'peek':143, 'feed':223, 'idea':251, 'knock':178 if q.prop else 240, 'shadow':256,
                               'flood':172, 'radio':217, 'skiff':200, 'photo':162, 'monitor':183,
                               'hand':266 if q.prop!='bread' else 240, 'floor':272, 'drop':270,
                               'unlock':284}.get(v,240))
    return center + (x - 240)*.32, 135+(y-135)*.5, z*16/9
