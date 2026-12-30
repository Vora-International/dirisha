# local server that behaves like the live one: clean addresses, 404 page, same security rules
import gzip,http.server,json,os,sys
R=os.path.abspath(sys.argv[1]); C=json.load(open(R+'/vercel.json'))['headers'][0]['headers'] if os.path.exists(R+'/vercel.json') else []
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2','.webmanifest':'application/manifest+json'}
    def __init__(s,*a,**k): super().__init__(*a,directory=R,**k)
    def end_headers(s):
        for h in C:
            if h['key']!='Strict-Transport-Security': s.send_header(h['key'],h['value'])
        super().end_headers()
    def do_GET(s):
        p=s.path.split('?')[0]; f=R+p
        if p!='/' and not os.path.splitext(p)[1] and os.path.exists(f+'.html'): s.path=p+'.html'
        elif p=='/vercel.json' or (p!='/' and not os.path.exists(f)):
            b=open(R+'/404.html','rb').read(); s.send_response(404); s.send_header('Content-Type','text/html; charset=utf-8'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        # squeeze text like the live server does
        f=s.translate_path(s.path); f=os.path.join(f,'index.html') if os.path.isdir(f) else f
        if f.endswith(('.html','.css','.js','.svg','.txt','.xml')) and 'gzip' in s.headers.get('Accept-Encoding',''):
            b=gzip.compress(open(f,'rb').read(),6); s.send_response(200); s.send_header('Content-Type',s.guess_type(f)); s.send_header('Content-Encoding','gzip'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[2])),S).serve_forever()
