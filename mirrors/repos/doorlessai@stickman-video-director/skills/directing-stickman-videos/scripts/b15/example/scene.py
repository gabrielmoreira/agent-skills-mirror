"""A worked, two-beat price example. Adapt both the artwork and the cues for a new story."""
from canvas import circle_note, e, field, green, let, pop, sin, tag
from actors import Person
from shots import bars


class Seller(Person):
    cast = {'Shay': ('bob', 'd2a384', '693734', 'cb7657', 'apron', False)}


def mug(a, handle):
    with a.at(*handle, r=-5):
        a.o(0, 0, 25, 19, '9ac8bd', 2)
        a.o(0, 0, 14, 10, 'f5eedf', 2)
        a.b(10, -48, 121, 102, '9ac8bd', 2, 23)
        a.o(70, -41, 61, 14, 'e0ebcf', 2)
        for x in (56, 84):
            a.o(x, -2, 4, 6, '251d23', 0)
        a.l((58, 12), (70, 27, 82, 12), w=2)


def draw(a, t, spec, cues):
    price, cost = (spec['numbers'][key] for key in ('price', 'cost'))
    if not (0 <= cost <= price and price > 0):
        raise ValueError('Use a different drawing for losses or free goods')
    field(a, 'dfc9a3', x=a.w/2, y=a.h*.41)
    if t < cues[1]['start']:
        x, y = (169, 353) if a.portrait else (319, 159)
        actor = Seller('Shay', round(t*30), x, y, 1.1, 1)
        actor.show(a, m=.9, g=26, p=9, r=3*sin(t*4), blink=(30, 67))
        handle = (x+145, y+114+20*sin(t*3))
        mug(a, handle)
        actor.arm(a, True, handle, bend=(19, 53))
        actor.arm(a, False)
        tag(a, x+189, y-16, price, 1.21*pop(t, .29, .75), -6, green)
        return
    q = (t-cues[1]['start']) / (spec['seconds']-cues[1]['start'])
    pt = (147, 273) if a.portrait else (304, 142)
    bars(a, q*1.7, [('Sale', 0, price, '74ad87'), ('Cost', 0, cost, 'c7886a')],
         price, pt, width=a.w*.46)
    with a.at(a.w/2, a.h*.64, pop(q, .46, .65), -2):
        let(a, 0, 13, f'${price} - ${cost} = ${price-cost}', 48, green, 335, 2)
        circle_note(a, 0, 0, 173, 58, e(q, .68, .94))
