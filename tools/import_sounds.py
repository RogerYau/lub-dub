"""Extract short valve sound samples. See docs/audio.md for credits and rationale."""
import base64
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from scipy import signal

folder = Path(sys.argv[1])
manifest = {path: h for h, path in (row.split() for row in (folder / "SHA256SUMS.txt").read_text().splitlines())}
# PCG channel, seconds from the beginning of each source. First pair is for study.
cuts = [(3, 22.512, 22.765), (6, 20.061, 20.362), (7, 10.985, 11.281)]
sounds = []
for number, s1, s2 in cuts:
    name = f"ECGPCG{number:04}"
    for ext in ['hea','dat']:
        file = f"{name}.{ext}"
        assert hashlib.sha256((folder/file).read_bytes()).hexdigest() == manifest['WFDB/'+file]
    header = (folder/(name+'.hea')).read_text().splitlines()
    assert header[0].split()[2:] == ['8000', '240000'] and header[2].endswith('PCG')
    pcg = np.fromfile(folder/(name+'.dat'),dtype='<i2').reshape(-1,int(header[0].split()[1]))[:,1]
    def filtered(x, band):
        return signal.sosfiltfilt(signal.butter(4,band,fs=8000,btype='bandpass',output='sos'),x)
    # Keep the chest resonance, bringing out upper harmonics on small speakers.
    pcg = (filtered(pcg,[43,460]) + 3*filtered(pcg,[90,260])
           + 4*filtered(pcg,[148,340]))
    pair = []
    for start, length in [(s1, .107),(s2,.088)]:
        offset = round(start*8000)
        cut = pcg[offset:offset+round(length*8000)] * signal.windows.tukey(round(length*8000),.28)
        # Soft compression brings up quieter transients, especially S2.
        cut = np.tanh(.48 * cut / np.std(cut))
        cut /= np.max(np.abs(cut))
        pair.append(base64.b64encode(np.round(cut*32767).astype('<i2').tobytes()).decode())
    sounds.append(pair)
out = Path(__file__).resolve().parents[1] / "src" / "tones.ts"
out.write_text("// Generated from PhysioNet EPHNOGRAM 1.0.0 under ODC-By 1.0. See docs/audio.md.\nexport const pairs = " + json.dumps(sounds) + ".map(pair => pair.map(value => {\n" +
"""  const bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const data = new DataView(bytes.buffer);
  return Float32Array.from({length: bytes.length/2}, (_,i)=>data.getInt16(2*i,true)/32768);
}));
""")
