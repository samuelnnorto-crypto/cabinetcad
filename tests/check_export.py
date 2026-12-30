"""Read 1:1 DXF and verify every blank against an independent CSV reader."""
from pathlib import Path
import argparse, collections, csv
from fractions import Fraction
import ezdxf

def verify(dxf, cutlist):
    doc=ezdxf.readfile(dxf)
    assert doc.units==1, 'Expected inches'
    audit=doc.audit()
    assert not audit.errors and not audit.fixes, 'DXF required repair'
    blanks=[]
    for poly in doc.modelspace().query('LWPOLYLINE[layer=="CUT"]'):
        pts=list(poly.get_points('xy'))
        assert len(pts)==4 and poly.closed
        xs,ys=zip(*pts)
        length,width=max(xs)-min(xs),max(ys)-min(ys)
        assert len(set(xs))==len(set(ys))==2 and len(set(pts))==4
        assert all(p[0]==q[0] or p[1]==q[1] for p,q in zip(pts,pts[1:]+pts[:1]))
        blanks.append((Fraction(float(length)),Fraction(float(width))))
    with Path(cutlist).open(encoding='utf-8-sig',newline='') as f:
        expected=[]
        for row in csv.DictReader(f):
            measures=[]
            for col in ['length','width','thickness']:
                v=Fraction(row[col+'_in'])
                assert v==sum(Fraction(t) for t in row[col+'_fraction_in'].split())
                measures.append(v)
            expected.extend([tuple(measures[:2])]*int(row['qty']))
    assert expected and collections.Counter(blanks)==collections.Counter(expected)
    print(len(blanks),'blanks match. Net area (in²)',float(sum(w*d for w,d in blanks)))
if __name__=='__main__':
    sample=Path(__file__).resolve().parents[1]/'samples'
    cli=argparse.ArgumentParser()
    cli.add_argument('--dxf',type=Path,default=sample/'A-101.dxf')
    cli.add_argument('--csv',type=Path,default=sample/'A-101.csv')
    cfg=cli.parse_args()
    verify(cfg.dxf,cfg.csv)
