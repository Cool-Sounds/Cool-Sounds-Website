#!/usr/bin/env python3
"""Validate editorial CoolSounds content before Hugo deploys."""
from pathlib import Path
from datetime import datetime
import yaml,re,sys
base=Path(__file__).resolve().parents[1]
errors=[];warnings=[]
slug_re=re.compile(r'^[a-z0-9][a-z0-9-]*$')
time_re=re.compile(r'^([01]\d|2[0-3]):[0-5]\d$')
def read(p):
    text=p.read_text(encoding='utf8')
    if not text.startswith('---\n'):raise ValueError(f'YAML frontmatter missing: {p}')
    return yaml.safe_load(text.split('---',2)[1]) or {}
bands={}
for path in (base/'content/bands').glob('*.md'):
    if path.name=='_index.md':continue
    try:b=read(path)
    except Exception as e: errors.append(f'{path.name}: {e}');continue
    slug=path.stem
    if not slug_re.fullmatch(slug):errors.append(f'Invalid band filename: {path.name}')
    if not b.get('title'):errors.append(f'{path.name}: missing band title')
    if slug in bands:errors.append(f'Duplicate slug: {slug}')
    bands[slug]=b
    photo=b.get('photo','')
    if photo and photo.startswith('/images/') and not (base/'static'/photo.lstrip('/')).is_file():warnings.append(f'{path.name}: image not in repo: {photo}')
    for k,url in (b.get('links') or {}).items():
        if url and not str(url).startswith(('https://','http://')):warnings.append(f'{path.name}: {k} link should start with https://')
for path in (base/'content/news').glob('*.md'):
    if path.name=='_index.md':continue
    try:n=read(path)
    except Exception as e:errors.append(f'news/{path.name}: {e}');continue
    if not n.get('title'):errors.append(f'news/{path.name}: missing title')
    try:datetime.strptime(str(n.get('date',''))[:10], '%Y-%m-%d')
    except ValueError:errors.append(f'news/{path.name}: date must be YYYY-MM-DD')
    img=n.get('image','')
    if img and img.startswith('/images/') and not (base/'static'/img.lstrip('/')).is_file():warnings.append(f'news/{path.name}: image not in repo: {img}')
sp_file=base/'data/sponsors.yaml'
if sp_file.is_file():
    sp=yaml.safe_load(sp_file.read_text(encoding='utf8')) or {}
    for i,sponsor in enumerate(sp.get('sponsors') or []):
        label=f"sponsors #{i+1}"
        if not (sponsor or {}).get('name'):errors.append(f'{label}: missing name')
        sponsor=sponsor or {}
        url=sponsor.get('url') or ''
        if url and not str(url).startswith(('https://','http://','mailto:')):errors.append(f"{label} ({sponsor.get('name')}): link must start with https:// or mailto:")
        logo=sponsor.get('logo') or ''
        if logo and logo.startswith('/images/') and not (base/'static'/logo.lstrip('/')).is_file():warnings.append(f"{label} ({sponsor.get('name')}): logo not in repo: {logo}")
event_file=base/'content/event/_index.md'
if event_file.is_file():
    try:ev=read(event_file)
    except Exception as e:errors.append(f'event/_index.md: {e}');ev={}
    for key in ('banner_video','banner_video_av1','banner_poster'):
        f=ev.get(key) or ''
        if f and f.startswith('/') and not (base/'static'/f.lstrip('/')).is_file():warnings.append(f'event: {key} not in repo: {f}')
    if ev.get('banner_video_av1') and not ev.get('banner_video'):warnings.append('event: banner_video_av1 without banner_video is not shown; add the MP4 (H.264) too')
    if ev.get('banner_video') and not ev.get('banner_poster'):warnings.append('event: banner_video has no banner_poster; size falls back to 16:9')
settings=yaml.safe_load((base/'data/settings.yaml').read_text())
current=int(settings.get('featured_year',0))
for key,lo,hi in (('venue_lat',-90,90),('venue_lon',-180,180)):
    value=settings.get(key)
    if value in (None,''):continue
    try:ok=lo<=float(value)<=hi
    except ValueError:ok=False
    if not ok:errors.append(f'settings: {key} must be a number between {lo} and {hi}')
if bool(settings.get('venue_lat'))!=bool(settings.get('venue_lon')):errors.append('settings: venue_lat and venue_lon go together')
years={}
for path in (base/'content/years').glob('*.md'):
    if path.name=='_index.md':continue
    try:y=read(path)
    except Exception as e:errors.append(f'{path.name}: {e}');continue
    year=int(y.get('year',0));years[year]=y
    if path.stem!=str(year):errors.append(f'{path.name}: year field {year} must match filename')
    if not y.get('title'):errors.append(f'{path.name}: missing title')
    if y.get('event_date'):
        try:datetime.strptime(str(y['event_date']), '%Y-%m-%d')
        except ValueError:errors.append(f'{path.name}: event_date must be YYYY-MM-DD')
    if y.get('start_time') and not time_re.fullmatch(str(y['start_time'])):errors.append(f'{path.name}: start_time must be HH:MM')
    refs=list(y.get('lineup') or [])
    for si,stage in enumerate(y.get('stages') or []):
        name=stage.get('name','').strip()
        if not name:errors.append(f'{year}: Stage {si+1} has no name')
        if bool(stage.get('lat'))!=bool(stage.get('lon')):errors.append(f'{year} {name}: lat and lon go together')
        for key,lo,hi in (('lat',-90,90),('lon',-180,180)):
            if stage.get(key) in (None,''):continue
            try:ok=lo<=float(stage[key])<=hi
            except ValueError:ok=False
            if not ok:errors.append(f'{year} {name}: {key} must be a number between {lo} and {hi}')
        occupied=[]
        stage_slots=stage.get('slots') or []
        year_slots=[slot for st in (y.get('stages') or []) for slot in (st.get('slots') or [])]
        nightly=any(time_re.fullmatch(str(slot.get('start',''))) and int(str(slot['start'])[:2])>=12 for slot in year_slots)
        for slot in stage_slots:
            band=str(slot.get('band','')).removesuffix('.md')
            refs.append(band)
            begin,end=str(slot.get('start','')),str(slot.get('end',''))
            if not (time_re.match(begin) and time_re.match(end)):
                errors.append(f'{year}/{name}/{band}: time must be HH:MM');continue
            bmin=int(begin[:2])*60+int(begin[3:])
            emin=int(end[:2])*60+int(end[3:])
            # A night festival can continue after midnight, e.g. 23:40–00:20.
            shift=1440 if nightly and bmin<360 else 0
            begin_min=bmin+shift
            end_min=emin+shift+(1440 if emin<=bmin else 0)
            if end_min-begin_min>6*60:errors.append(f'{year}/{name}/{band}: set cannot exceed 6 hours (check midnight)')
            for old_start,old_end,old_band in occupied:
                if begin_min<old_end and old_start<end_min:
                    errors.append(f'{year}/{name}: overlapping sets {old_band} and {band}')
            occupied.append((begin_min,end_min,band))
    for ref in refs:
        if str(ref).removesuffix('.md') not in bands:errors.append(f'{year}: missing band ref {ref}')
if current not in years:errors.append(f'Website featured_year {current} has no year entry')
print(f'Checked: {len(bands)} bands, {len(years)} years.\n')
for item in warnings:print('WARNING:',item)
for item in errors:print('ERROR:',item)
if errors:print(f'FAILED: {len(errors)} error(s)');sys.exit(1)
print('PASS: references, stages, dates and schedules are valid.')
