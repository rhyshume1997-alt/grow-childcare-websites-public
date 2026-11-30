# Builds the two animation contact sheets from the timed frames in evidence/screenshots/growth (run after growth-frames.mjs).
from PIL import Image, ImageDraw
d = 'apps/grow/evidence/screenshots/growth/'; out = 'apps/grow/evidence/screenshots/'
ts = ['0100', '0600', '1200', '1800', '2400', '3000', '3600', '5000']
def sheet(prefix, crop, size, cols, name):
    ims = [Image.open(d + f'{prefix}-{t}ms.jpg').crop(crop).resize(size) for t in ts]
    rows = (len(ims) + cols - 1) // cols; pad = 24
    c = Image.new('RGB', (cols * size[0], rows * (size[1] + pad)), 'white'); dr = ImageDraw.Draw(c)
    for i, im in enumerate(ims):
        x = (i % cols) * size[0]; y = (i // cols) * (size[1] + pad); c.paste(im, (x, y + pad)); dr.text((x + 8, y + 6), f'{int(ts[i]) / 1000:.1f} s after load', fill='#233d32')
    c.save(out + name, 'JPEG', quality=88); print(name, c.size)
sheet('desktop', (660, 0, 1360, 760), (350, 380), 4, 'animation-sequence-desktop.jpg')
sheet('mobile', (0, 400, 390, 844), (260, 296), 4, 'animation-sequence-mobile.jpg')
