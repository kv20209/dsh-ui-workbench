    function fxBurst(st, fx, x, y) {
      for (var i = 0; i < 18; i++) {
        var a = Math.random() * 6.28
        var sp = 40 + Math.random() * 90
        st.burst.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, r: 1 + Math.random() * 2 })
      }
    }

    function draw(g, st, fx, W, H, T, dt, o) {
      var n = fx.name
      var i, p
      if (n === 'gradflow') {
        var lg = g.createLinearGradient(0, 0, W, H)
        var hue = Math.round((T * 12) % 60)
        lg.addColorStop(0, rgba(o.col, 0.14 * o.ops))
        lg.addColorStop(0.5, 'hsla(' + (215 + hue) + ',80%,62%,' + (0.22 * o.ops) + ')')
        lg.addColorStop(1, rgba(o.col, 0.1 * o.ops))
        g.fillStyle = lg
        g.fillRect(0, 0, W, H)
        return
      }
      if (n === 'aurora') {
        for (var b = 0; b < 3; b++) {
          g.beginPath()
          var base = H * (0.22 + b * 0.16)
          for (var x = 0; x <= W; x += 24) {
            var y = base + Math.sin(x / 130 + T * 0.8 + b) * 26
            if (x === 0) g.moveTo(x, y)
            else g.lineTo(x, y)
          }
          g.lineTo(W, H)
          g.lineTo(0, H)
          g.closePath()
          var ag = g.createLinearGradient(0, base - 40, 0, base + 120)
          ag.addColorStop(0, rgba(o.col, 0.16 * o.ops))
          ag.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = ag
          g.fill()
        }
        return
      }
      if (n === 'grid') {
        g.strokeStyle = rgba(o.col, 0.16 * o.ops)
        g.lineWidth = 1
        var step = 72
        for (var gx = ((T * 18) % step) - step; gx < W; gx += step) {
          g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, H); g.stroke()
        }
        for (var gy = 0; gy < H; gy += step) {
          g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.stroke()
        }
        var sweepp = (T * 0.18) % 1
        var sw = g.createLinearGradient(0, sweepp * H - 120, 0, sweepp * H + 120)
        sw.addColorStop(0, rgba(o.col, 0))
        sw.addColorStop(0.5, rgba(o.col, 0.2 * o.ops))
        sw.addColorStop(1, rgba(o.col, 0))
        g.fillStyle = sw
        g.fillRect(0, sweepp * H - 120, W, 240)
        return
      }
      if (n === 'glow') {
        for (var k = 0; k < 4; k++) {
          var cxp = W * (0.15 + k * 0.24) + Math.sin(T * 0.5 + k) * 30
          var cyp = H * (0.3 + (k % 2) * 0.35) + Math.cos(T * 0.4 + k) * 24
          var rad = (60 + Math.sin(T * 0.9 + k) * 26) * (o.size / 3)
          var rg = g.createRadialGradient(cxp, cyp, 0, cxp, cyp, rad)
          rg.addColorStop(0, rgba(o.col, 0.22 * o.ops))
          rg.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = rg
          g.beginPath(); g.arc(cxp, cyp, rad, 0, 6.2832); g.fill()
        }
        return
      }
      if (n === 'stars') {
        st.ps.forEach(function (q, idx) {
          var a = (0.25 + 0.55 * Math.abs(Math.sin(T * 1.6 + q.ph))) * o.ops
          g.fillStyle = rgba(o.col, a)
          g.beginPath()
          g.arc(q.x, q.y, 0.8 + (idx % 3) * 0.7, 0, 6.2832)
          g.fill()
        })
        return
      }
      if (n === 'net') {
        st.ps.forEach(function (q) {
          q.x += Math.cos(q.ph + T * 0.3) * 14 * dt * o.speed
          q.y += Math.sin(q.ph + T * 0.27) * 14 * dt * o.speed
          if (q.x < 0) q.x = W; if (q.x > W) q.x = 0
          if (q.y < 0) q.y = H; if (q.y > H) q.y = 0
        })
        g.lineWidth = 1
        for (i = 0; i < st.ps.length; i++) {
          for (var j = i + 1; j < st.ps.length; j++) {
            var dx = st.ps[i].x - st.ps[j].x
            var dy = st.ps[i].y - st.ps[j].y
            var d2 = dx * dx + dy * dy
            if (d2 < 12000) {
              g.strokeStyle = rgba(o.col, (1 - d2 / 12000) * 0.28 * o.ops)
              g.beginPath(); g.moveTo(st.ps[i].x, st.ps[i].y); g.lineTo(st.ps[j].x, st.ps[j].y); g.stroke()
            }
          }
        }
        g.fillStyle = rgba(o.col, 0.7 * o.ops)
        st.ps.forEach(function (q) { g.beginPath(); g.arc(q.x, q.y, 1.6 * (o.size / 3), 0, 6.2832); g.fill() })
        return
      }
      if (n === 'matrix') {
        g.font = Math.round(11 * (o.size / 3)) + 'px Consolas,monospace'
        st.ps.forEach(function (q) {
          q.y += (40 + q.v * 40) * dt * o.speed
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W; q.ch = '01{}[]<>+=*/#'[Math.floor(Math.random() * 13)] }
          g.fillStyle = rgba(o.col, 0.55 * o.ops)
          g.fillText(q.ch, q.x, q.y)
        })
        return
      }
      if (n === 'ripple') {
        st.ripples = st.ripples || []
        if (T % 2 < dt) st.ripples.push({ x: Math.random() * W, y: Math.random() * H, r: 0, a: 1 })
        st.ripples.forEach(function (q) {
          q.r += 70 * dt * o.speed
          q.a -= dt * 0.5
          if (q.a > 0) {
            g.strokeStyle = rgba(o.col, Math.max(0, q.a) * 0.5 * o.ops)
            g.lineWidth = 1.4
            g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.2832); g.stroke()
          }
        })
        st.ripples = st.ripples.filter(function (q) { return q.a > 0 })
        return
      }
      if (n === 'confetti') {
        st.ps.forEach(function (q) {
          q.y += (40 + q.v * 60) * dt * o.speed
          q.x += Math.sin(T * 1.8 + q.ph) * 18 * dt
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W }
          g.save()
          g.translate(q.x, q.y)
          g.rotate((T * 1.6 + q.ph) % 6.2832)
          g.fillStyle = rgba(o.col, (0.35 + q.v * 0.45) * o.ops)
          g.fillRect(-o.size, -o.size * 0.5, o.size * 2, o.size)
          g.restore()
        })
        return
      }
      if (n === 'sakura') {
        st.ps.forEach(function (q) {
          q.y += (18 + q.v * 26) * dt * o.speed
          q.x += Math.sin(T * 0.9 + q.ph) * 22 * dt
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W }
          if (q.x > W + 12) q.x = -12
          g.save()
          g.translate(q.x, q.y)
          g.rotate(Math.sin(T + q.ph) * 0.9)
          g.fillStyle = rgba(o.col, 0.45 * o.ops)
          g.beginPath(); g.ellipse(0, 0, o.size * 1.7, o.size * 0.8, 0, 0, 6.2832); g.fill()
          g.restore()
        })
        return
      }
      if (n === 'leaves') {
        st.ps.forEach(function (q) {
          q.y += (24 + q.v * 30) * dt * o.speed
          q.x += Math.sin(T * 0.7 + q.ph) * 30 * dt
          if (q.y > H + 12) { q.y = -12; q.x = Math.random() * W }
          g.save()
          g.translate(q.x, q.y)
          g.rotate(T * 1.2 + q.ph)
          g.fillStyle = rgba(o.col, 0.4 * o.ops)
          g.beginPath(); g.ellipse(0, 0, o.size * 1.9, o.size * 0.9, 0, 0, 6.2832); g.fill()
          g.strokeStyle = rgba(o.col, 0.2 * o.ops)
          g.lineWidth = 0.8
          g.beginPath(); g.moveTo(-o.size * 1.7, 0); g.lineTo(o.size * 1.7, 0); g.stroke()
          g.restore()
        })
        return
      }
      if (n === 'comet') {
        st.ps.forEach(function (q) {
          q.x += 140 * dt * o.speed
          q.y += 84 * dt * o.speed
          if (q.x > W + 40 || q.y > H + 40) { q.x = -50; q.y = Math.random() * H * 0.55 }
          var tg = g.createLinearGradient(q.x, q.y, q.x - 74, q.y - 44)
          tg.addColorStop(0, rgba(o.col, 0.9 * o.ops))
          tg.addColorStop(1, rgba(o.col, 0))
          g.strokeStyle = tg
          g.lineWidth = 2 * (o.size / 3)
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 74, q.y - 44); g.stroke()
          g.fillStyle = rgba(o.col, 0.95 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, 1.6 * (o.size / 3), 0, 6.2832); g.fill()
        })
        return
      }
      if (n === 'lightning') {
        var lb = st.bolt || (st.bolt = { flash: 0, pts: [] })
        if (lb.flash > 0) lb.flash -= dt
        if (lb.flash <= 0 && Math.random() < dt * 0.6) {
          lb.flash = 0.26
          lb.pts = []
          var bx = W * (0.12 + Math.random() * 0.76)
          var by = 0
          lb.pts.push({ x: bx, y: by })
          while (by < H * (0.5 + Math.random() * 0.4)) {
            by += 18 + Math.random() * 26
            bx += (Math.random() - 0.5) * 44
            lb.pts.push({ x: bx, y: by })
          }
        }
        if (lb.flash > 0 && lb.pts.length > 1) {
          var la = Math.min(1, lb.flash / 0.26)
          g.strokeStyle = rgba(o.col, 0.85 * la * o.ops)
          g.lineWidth = 2
          g.beginPath()
          lb.pts.forEach(function (q, k) { if (k === 0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y) })
          g.stroke()
          g.strokeStyle = 'rgba(255,255,255,' + (0.5 * la * o.ops) + ')'
          g.lineWidth = 0.8
          g.stroke()
        }
        return
      }
      if (n === 'pulseWave') {
        var pwv = st.pulses || (st.pulses = [])
        if (pwv.length < 4 && Math.random() < dt * 1.4) pwv.push({ r: 0, a: 0.85 })
        pwv.forEach(function (q) { q.r += 120 * dt * o.speed; q.a -= dt * 0.32 })
        st.pulses = pwv.filter(function (q) { return q.a > 0 })
        st.pulses.forEach(function (q) {
          g.strokeStyle = rgba(o.col, Math.max(0, q.a) * 0.5 * o.ops)
          g.lineWidth = 1.6 * (o.size / 3)
          g.beginPath(); g.arc(W / 2, H / 2, q.r, 0, 6.2832); g.stroke()
        })
        return
      }
      if (n === 'hexgrid') {
        var hr = 26 * (o.size / 3)
        var hdx = hr * 1.5
        var hdy = hr * Math.sqrt(3)
        var hox = (T * 14) % hdx
        g.strokeStyle = rgba(o.col, 0.18 * o.ops)
        g.lineWidth = 1
        for (var hc = -1; hc < W / hdx + 1; hc++) {
          for (var hrow = -1; hrow < H / hdy + 1; hrow++) {
            var hx = hc * hdx + hox
            var hy = hrow * hdy + (hc % 2 ? hdy / 2 : 0)
            g.beginPath()
            for (var hk = 0; hk < 6; hk++) {
              var ha = Math.PI / 3 * hk + Math.PI / 6
              var hpx = hx + hr * Math.cos(ha)
              var hpy = hy + hr * Math.sin(ha)
              if (hk === 0) g.moveTo(hpx, hpy); else g.lineTo(hpx, hpy)
            }
            g.closePath(); g.stroke()
          }
        }
        return
      }
      if (n === 'vortex') {
        var vmax = Math.max(W, H)
        st.ps.forEach(function (q) {
          if (q.rr == null) q.rr = 40 + Math.random() * vmax
          q.ph += dt * (0.8 + q.v) * o.speed
          q.rr -= 26 * dt * o.speed
          if (q.rr < 4) { q.rr = vmax * 0.55 + Math.random() * 90; q.ph = Math.random() * 6.2832 }
          var vx = W / 2 + Math.cos(q.ph) * q.rr * 0.62
          var vy = H / 2 + Math.sin(q.ph) * q.rr * 0.46
          g.fillStyle = rgba(o.col, (0.18 + 0.6 * (1 - q.rr / (vmax * 0.8))) * o.ops)
          g.beginPath(); g.arc(vx, vy, o.size * 0.8, 0, 6.2832); g.fill()
        })
        return
      }
      if (n === 'dna') {
        var amp = H * 0.22
        for (var st2 = 0; st2 < 2; st2++) {
          g.beginPath()
          for (var dx2 = -8; dx2 <= W + 8; dx2 += 6) {
            var dy2 = H / 2 + Math.sin(dx2 / 44 + T * 2 + st2 * Math.PI) * amp
            if (dx2 === -8) g.moveTo(dx2, dy2); else g.lineTo(dx2, dy2)
          }
          g.strokeStyle = rgba(o.col, 0.3 * o.ops)
          g.lineWidth = 1.4
          g.stroke()
        }
        for (var rx = 0; rx <= W; rx += 44) {
          var ra1 = H / 2 + Math.sin(rx / 44 + T * 2) * amp
          var ra2 = H / 2 + Math.sin(rx / 44 + T * 2 + Math.PI) * amp
          g.strokeStyle = rgba(o.col, 0.16 * o.ops)
          g.lineWidth = 1
          g.beginPath(); g.moveTo(rx, ra1); g.lineTo(rx, ra2); g.stroke()
          g.fillStyle = rgba(o.col, 0.5 * o.ops)
          g.beginPath(); g.arc(rx, ra1, 1.6 * (o.size / 3), 0, 6.2832); g.fill()
          g.beginPath(); g.arc(rx, ra2, 1.6 * (o.size / 3), 0, 6.2832); g.fill()
        }
        return
      }
      if (n === 'fire') {
        st.ps.forEach(function (q) {
          q.y -= (34 + q.v * 50) * dt * o.speed
          q.x += Math.sin(T * 2.4 + q.ph) * 14 * dt
          if (q.y < -14) { q.y = H + 10; q.x = Math.random() * W }
          var life = Math.max(0.05, 1 - (H - q.y) / H)
          var fg2 = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, o.size * (2 + life * 2.2))
          fg2.addColorStop(0, 'rgba(255,214,120,' + (0.5 * life * o.ops) + ')')
          fg2.addColorStop(0.55, rgba(o.col, 0.32 * life * o.ops))
          fg2.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = fg2
          g.beginPath(); g.arc(q.x, q.y, o.size * (2 + life * 2.2), 0, 6.2832); g.fill()
        })
        return
      }
      if (n === 'waves') {
        g.lineWidth = 1.2 * (o.size / 3)
        for (var wv = 0; wv < 5; wv++) {
          g.beginPath()
          var wbase = H * (0.16 + wv * 0.17)
          for (var wx = 0; wx <= W; wx += 8) {
            var wy = wbase + Math.sin(wx / 60 + T * 1.2 + wv * 0.8) * (10 + wv * 3)
            if (wx === 0) g.moveTo(wx, wy); else g.lineTo(wx, wy)
          }
          g.strokeStyle = rgba(o.col, (0.1 + wv * 0.04) * o.ops)
          g.stroke()
        }
        return
      }
      if (n === 'twinkle') {
        st.ps.forEach(function (q) {
          var tw = Math.max(0, Math.sin(T * (1 + q.v * 2) + q.ph))
          var ts = o.size * (0.5 + tw * 1.7)
          g.strokeStyle = rgba(o.col, tw * 0.8 * o.ops)
          g.lineWidth = 1
          g.beginPath()
          g.moveTo(q.x - ts, q.y); g.lineTo(q.x + ts, q.y)
          g.moveTo(q.x, q.y - ts); g.lineTo(q.x, q.y + ts)
          g.stroke()
          g.fillStyle = rgba(o.col, tw * 0.9 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, 1.5 * (o.size / 3), 0, 6.2832); g.fill()
        })
        return
      }
      // 粒子类：particle / meteor / snow / rain / bubble / firefly / gather / burst
      st.ps.forEach(function (q) {
        if (n === 'snow') {
          q.y += (26 + q.v * 26) * dt * o.speed
          q.x += Math.sin(T * 1.2 + q.ph) * 12 * dt
        } else if (n === 'rain') {
          q.y += 380 * dt * o.speed
        } else if (n === 'meteor') {
          q.x += 130 * dt * o.speed
          q.y += 92 * dt * o.speed
        } else if (n === 'bubble') {
          q.y -= (26 + q.v * 22) * dt * o.speed
          q.x += Math.sin(T * 1.4 + q.ph) * 8 * dt
        } else if (n === 'firefly') {
          q.x += Math.cos(q.ph + T * 0.9) * 20 * dt * o.speed
          q.y += Math.sin(q.ph + T * 1.1) * 20 * dt * o.speed
        } else if (n === 'gather') {
          if (fx.follow) {
            var ax = q.x - st.mouse.x
            var ay = q.y - st.mouse.y
            var ad = Math.sqrt(ax * ax + ay * ay) || 1
            if (ad < 150) { q.x -= (ax / ad) * 40 * dt; q.y -= (ay / ad) * 40 * dt }
          }
          q.x += Math.cos(q.ph) * 6 * dt * o.speed
          q.y += Math.sin(q.ph) * 6 * dt * o.speed
        } else {
          q.y -= (12 + q.v * 16) * dt * o.speed
          q.x += Math.sin(T * 0.6 + q.ph) * 6 * dt
        }
        if (q.y < -14) { q.y = H + 10; q.x = Math.random() * W }
        if (q.y > H + 14) { q.y = -10; q.x = Math.random() * W }
        if (q.x < -14) q.x = W + 10
        if (q.x > W + 14) q.x = -10
        var sz = o.size * (0.6 + q.r * 0.6)
        if (n === 'rain') {
          g.strokeStyle = rgba(o.col, 0.45 * o.ops)
          g.lineWidth = 1
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 2, q.y - 12); g.stroke()
        } else if (n === 'meteor') {
          var tg = g.createLinearGradient(q.x, q.y, q.x - 26, q.y - 18)
          tg.addColorStop(0, rgba(o.col, 0.75 * o.ops))
          tg.addColorStop(1, rgba(o.col, 0))
          g.strokeStyle = tg
          g.lineWidth = 1.6
          g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 26, q.y - 18); g.stroke()
        } else if (n === 'bubble') {
          g.strokeStyle = rgba(o.col, 0.4 * o.ops)
          g.lineWidth = 1
          g.beginPath(); g.arc(q.x, q.y, 2.4 + q.r * 2.4, 0, 6.2832); g.stroke()
        } else if (n === 'firefly' || n === 'gather') {
          var al = (0.35 + 0.5 * Math.abs(Math.sin(T * 2 + q.ph))) * o.ops
          var fg = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, sz * 3)
          fg.addColorStop(0, rgba(o.col, al))
          fg.addColorStop(1, rgba(o.col, 0))
          g.fillStyle = fg
          g.beginPath(); g.arc(q.x, q.y, sz * 3, 0, 6.2832); g.fill()
        } else {
          g.fillStyle = rgba(o.col, 0.5 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, sz, 0, 6.2832); g.fill()
        }
      })
      // 点击爆发
      st.burst.forEach(function (q) {
        q.x += q.vx * dt
        q.y += q.vy * dt
        q.vy += 40 * dt
        q.life -= dt * 0.9
        if (q.life > 0) {
          g.fillStyle = rgba(o.col, Math.max(0, q.life) * 0.8 * o.ops)
          g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.2832); g.fill()
        }
      })
      st.burst = st.burst.filter(function (q) { return q.life > 0 })
    }

    // ===== 取色面板（PS 式：可拖动实时改色，点面板外关闭） =====