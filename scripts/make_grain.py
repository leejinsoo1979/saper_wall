# 나무결 마감에 쓰는 결 그림(1.2 × 2.7 m)을 만든다: python3 scripts/make_grain.py
import cv2, numpy as np, os
W, H = 1024, 2048
def layer(fx, fy, seed):
    g = np.random.default_rng(seed).random((max(4, fy), max(4, fx))).astype(np.float32); g = np.concatenate([g, g[:, :3]], 1)
    big = cv2.resize(g, (int(W * g.shape[1] / (g.shape[1] - 3)), H), interpolation=cv2.INTER_CUBIC); return big[:, :W]
t = np.zeros((H, W), np.float32); a = 1; s = 0
for k in range(7):
    t += a * layer(int(38 * 1.75 ** k), int(2.2 * 1.6 ** k), k + 1); s += a; a *= .84
t /= s
x, y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
t = cv2.remap(t, (x + (layer(5, 5, 21) - .5) * 13 + (layer(14, 9, 22) - .5) * 4) % (W - 1), y, cv2.INTER_LINEAR)
band = layer(9, 2, 31); t = .95 * (t - t.mean()) / t.std() + .16 * (band - band.mean()) / band.std()
pore = cv2.GaussianBlur((layer(760, 90, 41) > .84).astype(np.float32), (1, 11), 0)
t = np.clip(.56 + t * .15 - pore * .16, 0, 1)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'tex', 'grain.webp')
cv2.imwrite(out, (t * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80]); print(os.path.getsize(out))
