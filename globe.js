/* Le Desk — globe animé du bandeau d'accueil (canvas 2D, sans bibliothèque).
   Les continents viennent de Natural Earth (domaine public, world-atlas land-110m) :
   42 000 points répartis sur la sphère, un bit par point (1 = terre). */
(function () {
  'use strict';
  const N = 42000;
  const TERRE = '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pKbCkJCaAlJSaAhITQEhKRQUpKagEJCaAkJSaAhITQEhKRUEpKbwEJCaAkJSKAhITQEhITUFhKTQEJCaAkJSKAhITWEhIDUFhKTQEJCaAkJQKgoISWEhIDUEhKBQEJCagkJQSgoISSEhIDUFhKBQEBCawkJASggITSEhIDUFhKAUEBCaQkJAagoIRSEgIDSFhaCUEBCKQkJAagoIRSEgIDSFhICUEBCKQkJAagoIQSkgIBSFhICUFBCKQkJAaAoLQSkhIBSFhICUFBCCQkBAKAoLASkhIBSFhIAQEBSCUkBAKAoLASkoIBSFhIAQFBKCUkJAKAoJASkoIASFhIAQFBICUkBAKAoJASEgJASlgIBQFBICUlBACAoJASEgJASkgIBQFBYCQkBBCAoJASEpJASkgIBQFBICQkJBCEgBBSEoJASkoKIQFBICQkJQCEgBBaEoJASEhIIQEBIKQkBZCEhJBaGoJASEhIIQkBIKQkFJCAgJBSGgJBSEhKIQkBICQlFJCAgJBSGgJBSEgJJQEJIKQkFJKAgJBaEgJRSEoLIQkBIKQkFJKAgBBSEgJBWEgLJQEBIKQkFJKAgBZaEgJBWEgJJQEBKKQkBJKAgBZaEgJRSEgJJQEAIKQkBIKAgBJaEgJBSEgpJQEAKKQkFKKggBJaEgBBSEgJJQEAJKQkFKKggBJaEgBBSFgJJQEAJKQkEIKAgBJaEoBBSFgpRUEABKQkEIKAgBJaEgABSEghBUEABKQlEIKAgBJaEgABSEghJUEAJKQlEAKAgFBakgAJSkohJQEAIKQkEAKAgFBaggAJSkogJQEAIKQkEAKAhFBaggABSEggBQEAgKUEEAKEhFBaAgABSEggBQEIoKUEEAKEgFBaAgEBSAggBQEIoKQEEAKEgFBaAgEBWgggBQEIoKQEEgKkAFAaAgFBWgggBQkAoKQEEgKgAFAaAgFBWAgkBUgAoKQEEgKgAFAaAgFBWAgkBUgAoCQEEoKkAFAagAFBSAgkBUgAoCUEEoKgAFgagAFRSAglBUgAoCUAEoKgAFgagAFQWAolBUAIoCUQEoKAAFgagAFQSgAlBUAAoCUQEqCABFoagAFQSiAlBQAAoCUQEqKAAFoKgAFASiAlBQAApCUQEqKEQFoKAAFASiIlRQAApAUQEqKERFoKAAFISiIlRUCApAQQEoKERFoKgAFICiAlRQiApAQREoCERFqKgAFICiAlRQiApAUREoAEQFqKAQFICCIlRQiApAUREoAEUFqKAQFYCDIlBAiIpAUREoIgVFqKAQFYCjIlBAiIpQQTEoIgVFqIAQFIGCIlBAiopQQTEoIAVFoIAQFICiYlBACopQATEoAEVFoIAQFKGCYlBACopAASEoAAXFoIAQFKGCYlBADopAASEoAAXFoIAcFKECYlBACopAASEoAAXFoIAcFIECQlBACopBATEoAAXEoIAUFIECQlAADopBATkoAAXEoIAUFIECQlAACohBASkoQgXEoIAUFIECQlAACohBASkoQgWEoAAUFKMCUlAACohBASkoQgWEoAAUEKMCUlAECohBASkoQgWEoAAUEKICUlAECghBASgoRAWkoAgUEKMCUlAECghBASggBAWkqAAUEIMCUFAECkhRASgiBAWkoAgcEIICUFAICkhBASggBgWgoAAUEIICUEAICkhRATggBgWgoAAUkIICUEAICkhBASggBgWgoBAUkIICUEAICkBBASggBgWggBAUkIICUEAICkBBASggBQWggBAUgIICUEAICkBBISgiBQWggBAUgIICUEAICkABISgABQWggBAUgIICUEAKCkABISgCBUWggBAUgIICUAQKCkABISgCBQWgiBQUgAJCUBQKCkABISgABQWgCBQUgAJCUAQKikARKSgABQSgCBQUgAJCUAAKCkARKCgABYSgKBQUgSJCUAAKCkARKCgABYSgCBQUgSJSUACKCEBRKCgABYSgABQUgSJQUACKCEFRKCgCRaSgABQVgKJQUACKCEEBKCgCRaCgABQRgKJQUASKSEEBKCoCRaGgABQRgCJQUASKSkEBKCIARaGgABQRgCJQVASKQkEBKDIARaGgCBSVgiJQRASKQkEBKCIARaCgCBSFgiJQRACKQkERKCoBRaCICBSFgiJQRACKQBERKCoBRaDICBSFgiJQRACKQBERKAoBRaCIABSBIiJQVAKKQBERKAoFRaCIABSBIiJQFAKKQBERKAoFRKCIABSBIiJQFAKKQBERKAJFRKCoABSBIiJQFIqIQBEBKAJFRKAoBBSBIiJQBIqIQFEBKAJFROAoFBGBIiJQBIqIQFEAKgJFRKAIFBGBIiJUBIqIQFEIKgJFRKAIFBGBogBUBIqIwFEoIgJFRKgIFBGBogBUBIqIwBEoIgJFQagIFBGBohBUBIqIUBEoIgJFQagIFBGBIlBEBIqCUBEoIgJFAagIFBGhIlBEBIqCUBEoIgJFoagIFAGhIlBEBIqCUBEoAgJFoIgIFAWhIlAEBIoCUBEoAkJFoIgIFAWhIlAEBIpAEREoAkJFoAgIFAWhIlAEhIpAEREoCkJFoAgIFIEjIlAEhIpAERAoCkJEoAgIFIEiIlAEhIpAERAoAkJEoAgIFYEiIFAEhIpAERAoAkdEoAgIFYEiIFAEhIhAERAqAkVAoAgIFYEiIFAEjIhAERAqAkVAoAgIEYEiIFAEjohAERAqAkVAoAgIEYEiIFQEioBAERAqAkVAoAgYEYEiIFQEioBAERAiAkVAoAgQAYEiIFQEioBAETAiAkVAoAgUAYEiIEQEioBAETACAkVAqAgUAYEiYEQEioBAESACAkVAiAgUAYEiYEQEioBAESgCAkVAiAgUAYEiQAQEioAQESgCAkXAiAgUAYEiQAQEioAQESgCAkXACAgUAQEiQAQEioAQESgCAkWACAgUACEiUAQECoARECgCAkSACAgUACEiUAQECgARECgAQkSgCAgUACMgUAAECAARECgAQkSgAAgUACIgUAAEiAARECgAQkCgAAgQACIgUACEiEABEAAARECgAAgQAAIgQACEgEABECAABECAAAgQAQIgQAAIgAABEAAABECAAAgAAAIgQAAIgAABEAAABECAABgAAAIgAAAIgAABEAAABECAABAAAAIgAAAIhAABEAAABECAABAAAQIgAAAIhAABIAAABEAAABAAAQIgAAAIgAABIAAABEAAABAIAQJAAAAIgAAAIAACBAAAABAIAQJAAAAIgAAAIAAABIAAABAIAABAAAAIAAAAIBAAAIAAABAAAABAAAAAAAAAIBAAAIAAABAAAABAIAAAAAEAIAAAAIAAAAAAAABAIAAAAAEAIAAAAIAAAAAAAgBAAAAAAAEAIAAAAIBAAAAAAgAAAAQAAIEAAAAAAIAAAAAAAgAAAAQAAAEAAAAEAIAAAAAAAgEAAAQAAAEAAAAEAIAACAAAAgAAAAgAAAEAAAAEAgAACAAAAgAAAAgAAAAAAAAEAAAAAAAAAgAAAAgEAAAAAAAEAAAAAAgAAgAAAAgAAAAAAAAEAAAAEAgAAAAAAAgAAAAgEAAAAAAAEAAAAAAgAAgAAAAgEAAAAAAAEAAAAEAgAAAAAAAgAAAAAAAAEAAAAEAgAAAAAAAgAAAAAAAAEAAAAEAAAAAAAAAgAAAAgAAAEAAAAEAAAAAAAAAgAAAAgAAAAAAAAEAAAAAAAQAgAAAAgAAAAAAAAEAAAAAAAQAAAAAAgAAAAAAAAMAAAAAAAQAAAAAAgAAAAAACAAAAAAAAAQAAAAAAAAAAAAACAAAAAAAAAQAAAAAAAAAAAAACAAAAAAAAAQAAAAQAAAAAEAACAAAAAAAAAAAAAAQAAAAAAAACAAAAAAAAAAAAAAQAAAAAAAACAAAACAAAAAAAAAAAAAAAAAACAAAACAAAAAAAAAQAAAAAAAACAAAACAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAACBAAABAQCAAASAgBAREAICQEgJCAkBJSCkBISQkBIRUgJKSEgJCCkhJSCkBJSUkBIRUkJKSkkJKCkhJSOkhJScktJTWkpKQ0kpKSklpaO0tJSe0tJbWlpLR2lpLT2tpee0tJaW0tJbWlpLb2lpLS2npbe0tJ7f09N6ekrP7+lpPT/l5/X8lJ/f8/N6fs/P6/k5P6/n5/38np/X83t+3s/v+/k9P+/39/28n9/3+35+Xu/v+3k9P6/39/y83t/f83t+/8/v+f29v//39/3+3t//+/v/f///////////////';
  // Les deux antennes de l'association
  const ANTENNES = [{ lat: 47.22, lon: -1.55 }, { lat: 48.86, lon: 2.35 }];  // Nantes, Paris
  const INCLINAISON = 0.38;                            // pôle Nord légèrement vers nous
  const TOUR_MS = 70000;                               // un tour complet en 70 s
  const DEPART = -(ANTENNES[0].lon * Math.PI / 180) - 0.35; // à l'ouverture, l'Europe arrive face à nous

  // Points de terre (latitude, longitude en radians)
  const bits = Uint8Array.from(atob(TERRE), (c) => c.charCodeAt(0));
  const pts = [];
  const G = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    if (!(bits[i >> 3] & (1 << (i & 7)))) continue;
    const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), t = G * i;
    pts.push(Math.asin(y), Math.atan2(Math.sin(t) * r, Math.cos(t) * r));
  }
  const sites = ANTENNES.map((a) => [a.lat * Math.PI / 180, a.lon * Math.PI / 180]);

  const reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'globe-desk';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, boucle = 0, derniere = 0;
  const obs = 'ResizeObserver' in window ? new ResizeObserver(taille) : null;

  function taille() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = W * dpr; canvas.height = H * dpr;
    dessiner(performance.now());
  }

  function projeter(lat, lon, rot, cx, cy, R) {
    const l = lon + rot, cl = Math.cos(lat);
    const X = cl * Math.sin(l), Y = Math.sin(lat), Z = cl * Math.cos(l);
    const ci = Math.cos(INCLINAISON), si = Math.sin(INCLINAISON);
    return [cx + R * X, cy - R * (Y * ci - Z * si), Y * si + Z * ci];
  }

  function dessiner(t) {
    if (!W) return;
    const etroit = W < 640;
    // Globe en bas à droite du bandeau, en partie coupé par le bord inférieur
    const R = etroit ? Math.min(H * 0.55, W * 0.4) : Math.min(H * 0.98, W * 0.27);
    const cx = W - R * (etroit ? 0.7 : 1.08), cy = etroit ? H * 0.5 : H * 0.9;
    const rot = DEPART + (reduit ? 0 : (t / TOUR_MS) * Math.PI * 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = etroit ? 0.4 : 1;

    // Halo d'atmosphère
    let g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.28);
    g.addColorStop(0, 'rgba(90, 170, 255, 0.30)'); g.addColorStop(1, 'rgba(90, 170, 255, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.28, 0, Math.PI * 2); ctx.fill();
    // Corps de la sphère, éclairé en haut à gauche
    g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    g.addColorStop(0, 'rgba(40, 70, 150, 0.55)'); g.addColorStop(0.7, 'rgba(10, 20, 70, 0.55)'); g.addColorStop(1, 'rgba(5, 8, 45, 0.85)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    // Continents en points
    const taillePt = Math.max(1.2, R / 120);
    for (let i = 0; i < pts.length; i += 2) {
      const p = projeter(pts[i], pts[i + 1], rot, cx, cy, R);
      if (p[2] <= 0.02) continue;
      const a = 0.25 + 0.75 * p[2];
      ctx.fillStyle = 'rgba(165, 220, 255,' + a.toFixed(2) + ')';
      const s = taillePt * (0.55 + 0.45 * p[2]);
      ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
    }

    // Liseré lumineux sur le bord
    ctx.save();
    ctx.shadowColor = 'rgba(120, 200, 255, 0.9)'; ctx.shadowBlur = R * 0.08;
    ctx.strokeStyle = 'rgba(170, 225, 255, 0.75)'; ctx.lineWidth = Math.max(1, R / 160);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Antennes (Nantes, Paris) : points menthe qui pulsent, en décalé, quand ils sont face à nous
    sites.forEach(([la, lo], k) => {
      const n = projeter(la, lo, rot, cx, cy, R);
      if (n[2] <= 0.05) return;
      const v = Math.min(1, n[2] * 1.6), ph = reduit ? 0.5 : ((t + k * 1200) % 2400) / 2400;
      const r0 = Math.max(1.8, R / 150);
      ctx.fillStyle = 'rgba(61, 217, 164,' + (0.95 * v).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(n[0], n[1], r0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(61, 217, 164,' + ((1 - ph) * 0.8 * v).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(n[0], n[1], r0 + ph * R / 18, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  function animer(t) {
    if (!canvas.isConnected) { boucle = 0; return; }
    if (t - derniere > 33) { derniere = t; dessiner(t); }   // ~30 images/s suffisent
    boucle = requestAnimationFrame(animer);
  }

  // Place le globe dans le bandeau (appelé à chaque rendu du tableau de bord)
  window.DeskGlobe = {
    monter(hote) {
      if (!hote) return;
      if (canvas.parentNode !== hote) {
        hote.prepend(canvas);
        if (obs) { obs.disconnect(); obs.observe(canvas); }
      }
      taille();
      if (!reduit && !boucle) boucle = requestAnimationFrame(animer);
    },
  };
  if (!obs) window.addEventListener('resize', () => canvas.isConnected && taille());
})();
