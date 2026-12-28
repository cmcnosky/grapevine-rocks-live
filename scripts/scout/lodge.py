"""Extract dated entertainment from the lodge's monthly calendar. Reject changed grids."""
import sys, re, json, calendar, datetime
import fitz

def read(page):
    parts = [(s['text'].strip(),(s['bbox'][0]+s['bbox'][2])/2,s['bbox'][1],s['color'])
             for b in page.get_text('dict')['blocks'] for line in b.get('lines',[]) for s in line['spans'] if s['text'].strip()]
    header = ' '.join(t for t,x,y,c in parts if y < 32)
    month = datetime.datetime.strptime(header, '%B %Y').date()
    names = 'SUNDAY MONDAY TUESDAY WEDNESDAY THURSDAY FRIDAY SATURDAY'.split()
    cols = [next(x for t,x,y,c in parts if t.upper()==name and y<55) for name in names]
    if cols != sorted(cols): raise ValueError('column order')
    col = lambda x:min(range(7),key=lambda i:abs(cols[i]-x))
    days = calendar.monthrange(month.year,month.month)[1]
    nums = {}
    for t,x,y,c in parts:
        if not t.isdecimal() or not 1<=int(t)<=days or y<50: continue
        day=month.replace(day=int(t))
        if 18 < x-cols[(day.weekday()+1)%7] < 53:
            nums.setdefault(day.day,y)
    if len(nums)!=days: raise ValueError('unverified calendar layout')
    for n,y in nums.items():
        day=month.replace(day=n)
        if day.isoformat()<sys.argv[2]: continue
        index=(day.weekday()+1)%7
        below=min([r for r in nums.values() if r>y+6]+[page.rect.height])
        cell=[(t,c) for t,x,r,c in parts if col(x)==index and y+6<r<below-4]
        text=' '.join(t for t,c in cell)
        if re.search('no entertainment|closed|private rental|cancel',text,re.I):continue
        red=' '.join(t for t,c in cell if c==0xff0000).replace('&Trio','& Trio')
        if re.search(r'Karaoke\b',text,re.I):
            title=re.search(r'Karaoke(?: w/ [\w.]+ [\w.]+)?',text,re.I)[0]
        elif red and ('FRIDAY NIGHT MEAL' in text.upper() or re.search(r'\b(Band|Concert|Live Music)\b',red,re.I)):
            title=re.sub(r"^New Year.?s Eve Party\s*", "",red,flags=re.I)
        else:continue
        if title:yield dict(title=title,artist=title,date=day.isoformat(),program="friday" if "FRIDAY NIGHT MEAL" in text.upper() else "special")

with fitz.open(sys.argv[1]) as doc:
    if len(doc)>12: raise ValueError('unexpected calendar size')
    print(json.dumps([row for page in doc for row in read(page)]))
