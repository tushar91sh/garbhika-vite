import { Component, Fragment, createRef } from 'react'
import { UiTag, css, routeHref } from './runtime.jsx'
import Footer from './Footer.jsx'
import Navigation from './Navigation.jsx'

export default class Home extends Component {
  mainRef = createRef();
  state = { p: 0, svc: 0, count: 0, w: typeof window !== 'undefined' ? window.innerWidth : 1280, h: typeof window !== 'undefined' ? window.innerHeight : 800 };
  componentDidMount() {
    const q = s => Array.from(this.mainRef.current?.querySelectorAll(s) || []);
    const ease = 'cubic-bezier(.2,.7,.2,1)';
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.anims = [];
    this.counted = this.state.count >= 1;
    const go = (el, kf, o) => { if (!this.reduceMotion.matches && el?.animate) this.anims.push(el.animate(kf, o)); };
    q('[data-w]').forEach((el, i) => go(el, [{ opacity: 0, translate: '0 0.5em', rotate: '6deg', filter: 'blur(8px)' }, { opacity: 1, translate: '0 0', rotate: '0deg', filter: 'blur(0)' }], { duration: 1000, delay: 150 + i * 90, easing: ease, fill: 'backwards' }));
    q('[data-rise]').forEach((el, i) => go(el, [{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }], { duration: 900, delay: i === 0 ? 60 : 900 + i * 140, easing: ease, fill: 'backwards' }));
    go(q('[data-v="core"]')[0], [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 1400, delay: 200, easing: ease, fill: 'backwards' });
    q('[data-v="ring"]').forEach((el, i) => {
      go(el, [{ opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }], { duration: 1400, delay: 100 + i * 140, easing: ease, fill: 'backwards' });
      go(el, [{ scale: 1 }, { scale: 1.04 + i * 0.02 }], { duration: 3800 + i * 900, delay: 1600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out', composite: 'add' });
    });
    const orbit = q('[data-v="orbit"]')[0];
    go(orbit, [{ opacity: 0, rotate: '-60deg' }, { opacity: 1, rotate: '0deg' }], { duration: 1600, delay: 500, easing: ease, fill: 'backwards' });
    go(orbit, [{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 70000, delay: 2100, iterations: Infinity, composite: 'add' });
    q('[data-v="chip"]').forEach(el => {
      go(el, [{ rotate: '60deg' }, { rotate: '0deg' }], { duration: 1600, delay: 500, easing: ease, fill: 'backwards' });
      go(el, [{ rotate: '0deg' }, { rotate: '-360deg' }], { duration: 70000, delay: 2100, iterations: Infinity, composite: 'add' });
    });
    go(q('[data-v="pulse"]')[0], [{ scale: 1, opacity: 1 }, { scale: 1.8, opacity: 0.4 }], { duration: 1200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    go(q('[data-v="marquee"]')[0], [{ translate: '0 0' }, { translate: '-50% 0' }], { duration: 40000, iterations: Infinity });
    go(q('[data-v="marquee2"]')[0], [{ translate: '0 0' }, { translate: '-50% 0' }], { duration: 30000, iterations: Infinity });

    const hero = q('[data-v="hero"]')[0], light = q('[data-v="light"]')[0];
    this.onMove = e => { if (!hero || !light) return; const r = hero.getBoundingClientRect(); light.style.setProperty('--x', ((e.clientX - r.left) / r.width * 100) + '%'); light.style.setProperty('--y', ((e.clientY - r.top) / r.height * 100) + '%'); };
    this.hero = hero;
    if (hero && !this.reduceMotion.matches) hero.addEventListener('pointermove', this.onMove);

    this.onScroll = () => {
      if (this.raf) return;
      this.raf = requestAnimationFrame(() => {
        this.raf = null;
        const j = this.mainRef.current?.querySelector('[data-v="journey"]');
        if (!j) return;
        const r = j.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
        if (Math.abs(p - this.state.p) > 0.004) this.setState({ p });
      });
    };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    this.onScroll();
    this.onR = () => this.setState({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', this.onR);

    const stats = q('[data-v="stats"]')[0];
    if (stats && !this.reduceMotion.matches && 'IntersectionObserver' in window) {
      this.io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting || this.counted) return;
        this.counted = true;
        const t0 = performance.now();
        const step = t => { const k = Math.min(1, (t - t0) / 1800); this.setState({ count: 1 - Math.pow(1 - k, 3) }); if (k < 1) (this.countFrame = requestAnimationFrame(step)); };
        (this.countFrame = requestAnimationFrame(step));
      }, { threshold: 0.2 });
      this.io.observe(stats);
    } else this.setState({ count: 1 });
  }
  componentWillUnmount() {
    (this.anims || []).forEach(a => a.cancel());
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onR);
    if (this.io) this.io.disconnect();
    this.hero?.removeEventListener('pointermove', this.onMove);
    cancelAnimationFrame(this.raf);
    this.raf = null;
    cancelAnimationFrame(this.countFrame);
  }
  scrollToStage(i) {
    const j = this.mainRef.current?.querySelector('[data-v="journey"]');
    if (!j) return;
    const targets = [0.02, 0.16, 0.43, 0.7, 0.86, 0.96];
    const top = j.getBoundingClientRect().top + window.scrollY + targets[i] * (j.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: this.reduceMotion.matches ? 'instant' : 'smooth' });
  }
  renderVals() {
    const { p, svc, count, w, h } = this.state;
    const stacked = w < 900;
    const roomy = !stacked && h >= 700;
    const basePx = Math.round(stacked ? Math.min(h * 0.3, 280, w * 0.8) : Math.min(h * (roomy ? 0.6 : 0.5), 560, w * 0.42));
    const S = 'Service.dc.html?s=';
    const stages = [
      { label: 'Preparation', title: 'Preparing for Pregnancy', body: 'Before pregnancy, some people choose to focus on preconception health, nutrition, lifestyle and overall wellbeing.', items: ['Preconception care', 'Pre-pregnancy nutrition', 'Healthy lifestyle habits'] },
      { label: 'First trimester', title: 'First Trimester Pregnancy', body: 'The first trimester is the beginning of pregnancy and can involve significant physical and emotional changes.', items: ['First trimester diet', 'First trimester yoga', 'Emotional changes during pregnancy'] },
      { label: 'Second trimester', title: 'Second Trimester Pregnancy', body: 'The second trimester can bring further changes as pregnancy progresses.', items: ['Second trimester nutrition', 'Second trimester yoga', 'Pregnancy wellness'] },
      { label: 'Third trimester', title: 'Third Trimester Pregnancy', body: 'The third trimester is the final stage of pregnancy before birth and can involve additional physical and emotional changes.', items: ['Third trimester diet', 'Third trimester yoga', 'Third trimester pregnancy care'] },
      { label: 'Birth preparation', title: 'Birth Preparation', body: 'Preparing for childbirth can involve learning about the birth process, discussing options with your healthcare team and preparing practically and emotionally.', items: ['Preparing for childbirth', 'Labour preparation', 'Birth classes'] },
      { label: 'Postpartum', title: 'Postpartum Recovery', body: 'The pregnancy journey continues after birth. Postpartum recovery can involve physical recovery, nutrition, emotional wellbeing and adapting to life with a newborn.', items: ['Postpartum recovery', 'Postpartum nutrition', 'New mother support'] },
    ];
    const fruits = [[4, 'a poppy seed'], [8, 'a raspberry'], [12, 'a lime'], [16, 'an avocado'], [20, 'a banana'], [24, 'an ear of corn'], [28, 'an aubergine'], [32, 'a squash'], [36, 'a papaya'], [40, 'a watermelon']];
    let idx, week = 0, j;
    if (p < 0.08) idx = 0;
    else if (p > 0.9) idx = 5;
    else { week = Math.min(40, Math.max(1, 1 + Math.floor((p - 0.08) / 0.82 * 40))); idx = week <= 13 ? 1 : week <= 27 ? 2 : week <= 36 ? 3 : 4; }
    const st = stages[idx];
    const light = 'radial-gradient(circle at 35% 30%,#fff,#fed6ff 55%,#e9b5ed)';
    if (idx === 0) j = { kicker: 'Before', big: '0', unit: 'Preparing body and mind', scale: 0.16, circle: '#efe5ee', ink: '#0f0014' };
    else if (idx === 5) j = { kicker: 'The fourth trimester', big: '40+', unit: 'weeks, and beyond', scale: 1, circle: light, ink: '#0f0014' };
    else {
      const f = fruits.find(x => week <= x[0]); const sc = 0.2 + week / 40 * 0.78;
      const dark = basePx * sc >= 320;
      j = { kicker: 'Week', big: String(week), unit: 'Baby is about the size of ' + f[1], scale: sc, circle: dark ? 'radial-gradient(circle at 35% 30%,#7a4f80,#330d3b 60%,#0f0014)' : light, ink: dark ? '#fff7fd' : '#0f0014' };
    }
    const segs = [[0, 0.08], [0.08, 0.08 + 13 / 40 * 0.82], [0.08 + 13 / 40 * 0.82, 0.08 + 27 / 40 * 0.82], [0.08 + 27 / 40 * 0.82, 0.08 + 36 / 40 * 0.82], [0.08 + 36 / 40 * 0.82, 0.9], [0.9, 1]];
    const svcs = [
      { heading: 'Garbh Sanskar & Coaching', body: 'Explore traditional Garbh Sanskar practices through structured guidance designed to complement your pregnancy journey.', href: S + 'garbh-sanskar' },
      { heading: 'Pregnancy Yoga', body: 'Discover pregnancy-appropriate yoga, movement and relaxation practices with professional guidance.', href: S + 'pregnancy-yoga' },
      { heading: 'Pregnancy Nutrition', body: 'Understand pregnancy nutrition, dietary needs and healthy eating with guidance from qualified professionals.', href: S + 'pregnancy-nutrition' },
      { heading: 'Psychological Support', body: 'Pregnancy can bring emotional and psychological changes. Access a supportive space to discuss concerns with appropriate professionals.', href: S + 'psychological-support' },
      { heading: 'Mental Wellness', body: 'Explore mindfulness, relaxation, stress management and other approaches that can support emotional wellbeing during pregnancy.', href: S + 'mental-wellness' },
      { heading: 'Pregnancy Guidance', body: 'Get structured guidance and support as you navigate the different stages and questions that come with pregnancy.', href: S + 'pregnancy-guidance' },
    ];
    const touch = w < 720;
    return {
      j: { ...j, title: st.title, body: st.body, items: st.items, size: Math.round(basePx * j.scale) + 'px', base: basePx + 'px', textOrder: stacked ? 2 : 0, cols: stacked ? '1fr' : 'minmax(0,1fr) minmax(0,1fr)', roomy,
        stages: stages.map((s, i) => { const [a, b] = segs[i]; const f = Math.min(1, Math.max(0, (p - a) / (b - a))); return { label: s.label, anchor: 'stage-' + i, current: i === idx, fill: (f * 100).toFixed(1) + '%', color: i === idx ? '#0f0014' : '#7f747d', go: e => { e.preventDefault(); this.scrollToStage(i); } }; }) },
      services: svcs.map((c, i) => { const on = touch || svc === i; return { ...c, n: '0' + (i + 1), open: on, bg: on && !touch ? '#fff7fd' : 'transparent', color: on && !touch ? '#0f0014' : '#fff7fd', pad: on && !touch ? '30px 28px' : '26px 0', radius: on && !touch ? '24px' : '0', arrowBg: on ? '#e9b5ed' : 'transparent', arrowColor: '#0f0014', arrowBorder: on ? '#e9b5ed' : 'rgba(255,247,253,0.3)', rot: on ? '-45deg' : '0deg', enter: () => this.setState({ svc: i }) }; }),
      stats: [
        { value: Math.round(12000 * count).toLocaleString('en-IN') + '+', label: 'Mothers Supported' },
        { value: Math.round(45 * count) + '+', label: 'Verified Experts' },
        { value: Math.round(98 * count) + '%', label: 'Would Recommend Us' },
        { value: '24/7', label: 'Coach Availability' },
      ],
      diffs: [
        { icon: 'all_inclusive', t: 'Holistic support across physical, emotional and lifestyle dimensions' },
        { icon: 'verified', t: 'Expert-led guidance across relevant areas of pregnancy wellness' },
        { icon: 'timeline', t: 'Support throughout preparation, pregnancy and postpartum stages' },
        { icon: 'diversity_3', t: 'A supportive community for expecting mothers' },
      ],
      articles: [
        { title: 'Understanding the Fourth Trimester: What No One Tells You', category: 'Postpartum', readTime: '6 min read', image: '/garbhika-home/fourth-trimester.jpg' },
        { title: 'Nourishing the First Trimester: A Practical Nutrition Guide', category: 'Nutrition', readTime: '5 min read', image: '/garbhika-home/first-trimester-nutrition.jpg' },
        { title: 'Gentle Prenatal Yoga: Three Poses for Every Trimester', category: 'Yoga & Movement', readTime: '4 min read', image: '/garbhika-home/prenatal-yoga.jpg' },
      ],
    };
  }

  render() {
    const { mainRef } = this;
    const { j, services, stats, diffs, articles } = this.renderVals();
    return (
      <div className="zip-ui zip-Home reference-home">
        <Navigation active="home" />
        <UiTag tag="main" style={css("overflow:clip")} ref={mainRef}>

          <UiTag tag="section" data-v="hero" style={css("position:relative;min-height:100vh;display:flex;flex-direction:column;background:#0f0014;color:#fff7fd;overflow:hidden")}>
            <UiTag tag="div" data-v="light" style={css("position:absolute;inset:0;pointer-events:none;background:radial-gradient(520px circle at var(--x,72%) var(--y,42%),rgba(233,181,237,0.20),transparent 65%)")}></UiTag>
            <UiTag tag="div" style={css("position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgba(255,247,253,0.07) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(to bottom,#000,transparent 85%);-webkit-mask-image:linear-gradient(to bottom,#000,transparent 85%)")}></UiTag>
            <UiTag tag="div" style={css("position:relative;flex:1;width:100%;max-width:1280px;margin:0 auto;padding:clamp(120px,14vh,160px) 24px 48px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:48px;align-items:center")}>
              <UiTag tag="div" style={css("display:flex;flex-direction:column;gap:28px")}>
                <UiTag tag="span" data-rise="" style={css("display:inline-flex;align-items:center;gap:10px;width:fit-content;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,247,253,0.18);background:rgba(255,247,253,0.05);font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#e9b5ed")}><UiTag tag="span" data-v="pulse" style={css("width:7px;height:7px;border-radius:999px;background:#e9b5ed")}></UiTag>Welcome to Garbhika</UiTag>
                <UiTag tag="h1" style={css("margin:0;font-family:var(--garbhika-heading-font);font-weight:650;font-size:clamp(46px,6.2vw,92px);line-height:1.0;letter-spacing:-0.04em;color:#fff7fd")}>
                  <UiTag tag="span" data-w="" style={css("display:inline-block")}>A</UiTag> <UiTag tag="span" data-w="" style={css("display:inline-block")}>More</UiTag> <UiTag tag="span" data-w="" style={css("display:inline-block")}>Supported</UiTag> <UiTag tag="span" data-w="" style={css("display:inline-block")}>Pregnancy</UiTag> <UiTag tag="span" data-w="" style={css("display:inline-block")}>Journey</UiTag> <UiTag tag="span" data-w="" style={css("display:inline-block")}>Begins</UiTag> <UiTag tag="span" data-w="" style={css("display:inline-block")}>with</UiTag> <UiTag tag="em" data-w="" style={css("display:inline-block;font-style:italic;color:#e9b5ed")}>Garbhika</UiTag>
                </UiTag>
                <UiTag tag="p" data-rise="" style={css("margin:0;max-width:540px;font-size:18px;line-height:1.65;color:rgba(255,247,253,0.78);text-wrap:pretty")}>Pregnancy is a beautiful journey, but it can also bring new questions, physical changes and emotional challenges. Garbhika brings together pregnancy guidance, wellness support and expert-led services to help you navigate this journey with greater awareness and confidence.</UiTag>
                <UiTag tag="div" data-rise="" style={css("display:flex;flex-wrap:wrap;gap:12px")}>
                  <UiTag tag="a" href={routeHref("Book.dc.html")} style={css("display:inline-flex;align-items:center;gap:10px;padding:18px 30px;border-radius:999px;background:#e9b5ed;color:#0f0014;font-size:16px;font-weight:600;text-decoration:none;box-shadow:0 0 0 0 rgba(233,181,237,0.5);transition:transform .25s ease, box-shadow .25s ease")} hover={css("transform:translateY(-2px);box-shadow:0 0 0 8px rgba(233,181,237,0.18);color:#0f0014")}>Start Your Garbhika Journey <UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px")}>arrow_forward</UiTag></UiTag>
                  <UiTag tag="a" href={routeHref("Services.dc.html")} style={css("display:inline-flex;align-items:center;padding:18px 30px;border-radius:999px;border:1px solid rgba(255,247,253,0.3);color:#fff7fd;font-size:16px;font-weight:500;text-decoration:none")} hover={css("background:rgba(255,247,253,0.08);color:#fff7fd")}>Explore Our Services</UiTag>
                </UiTag>
              </UiTag>

              <UiTag tag="div" style={css("position:relative;justify-self:center;width:min(100%,560px);aspect-ratio:1")}>
                <UiTag tag="div" data-v="ring" style={css("position:absolute;inset:0;border-radius:999px;border:1px solid rgba(255,247,253,0.14)")}></UiTag>
                <UiTag tag="div" data-v="ring" style={css("position:absolute;inset:12%;border-radius:999px;border:1px dashed rgba(233,181,237,0.3)")}></UiTag>
                <UiTag tag="div" data-v="ring" style={css("position:absolute;inset:24%;border-radius:999px;background:radial-gradient(circle,rgba(233,181,237,0.28),transparent 70%)")}></UiTag>
                <UiTag tag="div" data-v="core" style={css("position:absolute;inset:27%;border-radius:999px;overflow:hidden;border:4px solid rgba(255,247,253,0.9);box-shadow:0 0 80px rgba(233,181,237,0.35)")}>
                  <UiTag tag="img" alt="A serene South Asian mother-to-be gently holding her belly, bathed in warm natural light." src="/garbhika-home/expecting-mother.jpg" style={css("width:100%;height:100%;object-fit:cover;display:block")} />
                </UiTag>
                <UiTag tag="div" className="home-orbit" data-v="orbit" style={css("position:absolute;inset:6%")}>
                  <UiTag tag="a" href={routeHref("Service.dc.html?s=garbh-sanskar")} style={css("position:absolute;left:50%;top:0;transform:translate(-50%,-50%);text-decoration:none")}><UiTag tag="span" data-v="chip" style={css("display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:#fff7fd;color:#0f0014;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,0.3)")}><UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px;color:#7a4f80")}>auto_awesome</UiTag>Garbh Sanskar</UiTag></UiTag>
                  <UiTag tag="a" href={routeHref("Service.dc.html?s=pregnancy-yoga")} style={css("position:absolute;left:93.3%;top:25%;transform:translate(-50%,-50%);text-decoration:none")}><UiTag tag="span" data-v="chip" style={css("display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:#fff7fd;color:#0f0014;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,0.3)")}><UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px;color:#7a4f80")}>self_improvement</UiTag>Yoga</UiTag></UiTag>
                  <UiTag tag="a" href={routeHref("Service.dc.html?s=pregnancy-nutrition")} style={css("position:absolute;left:93.3%;top:75%;transform:translate(-50%,-50%);text-decoration:none")}><UiTag tag="span" data-v="chip" style={css("display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:#fff7fd;color:#0f0014;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,0.3)")}><UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px;color:#7a4f80")}>restaurant</UiTag>Nutrition</UiTag></UiTag>
                  <UiTag tag="a" href={routeHref("Service.dc.html?s=psychological-support")} style={css("position:absolute;left:50%;top:100%;transform:translate(-50%,-50%);text-decoration:none")}><UiTag tag="span" data-v="chip" style={css("display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:#fff7fd;color:#0f0014;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,0.3)")}><UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px;color:#7a4f80")}>psychology</UiTag>Psychologist</UiTag></UiTag>
                  <UiTag tag="a" href={routeHref("Service.dc.html?s=mental-wellness")} style={css("position:absolute;left:6.7%;top:75%;transform:translate(-50%,-50%);text-decoration:none")}><UiTag tag="span" data-v="chip" style={css("display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:#fff7fd;color:#0f0014;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,0.3)")}><UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px;color:#7a4f80")}>spa</UiTag>Wellness</UiTag></UiTag>
                  <UiTag tag="a" href={routeHref("Community.dc.html")} style={css("position:absolute;left:6.7%;top:25%;transform:translate(-50%,-50%);text-decoration:none")}><UiTag tag="span" data-v="chip" style={css("display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;background:#fff7fd;color:#0f0014;font-size:14px;font-weight:500;white-space:nowrap;box-shadow:0 14px 34px rgba(0,0,0,0.3)")}><UiTag tag="span" className="material-symbols-outlined" style={css("font-size:19px;color:#7a4f80")}>forum</UiTag>Community</UiTag></UiTag>
                </UiTag>
              </UiTag>
            </UiTag>
            <UiTag tag="div" style={css("position:relative;border-top:1px solid rgba(255,247,253,0.1);padding:22px 0;overflow:hidden")}>
              <UiTag tag="div" aria-hidden="true" data-v="marquee" style={css("display:flex;width:max-content;gap:40px;font-family:var(--garbhika-heading-font);font-style:italic;font-size:clamp(22px,2.4vw,32px);color:rgba(255,247,253,0.55);white-space:nowrap")}>
                <UiTag tag="span">Garbh Sanskar</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Pregnancy Yoga</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Pregnancy Nutrition</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Psychological Support</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Mental Wellness</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Pregnancy Guidance</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag>
                <UiTag tag="span">Garbh Sanskar</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Pregnancy Yoga</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Pregnancy Nutrition</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Psychological Support</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Mental Wellness</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span">Pregnancy Guidance</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag>
              </UiTag>
            </UiTag>
          </UiTag>

          <UiTag tag="section" className="home-journey" data-v="journey" style={css("position:relative;height:560vh;background:#fff7fd")}>
            <UiTag tag="div" style={css("position:sticky;top:0;height:100vh;overflow:hidden;display:flex;flex-direction:column")}>
              <UiTag tag="div" style={css(`flex:1;min-height:0;width:100%;max-width:1280px;margin:0 auto;padding:92px 24px 16px;display:grid;grid-template-columns:${j.cols};gap:16px 48px;align-items:center;align-content:center`)}>
                <UiTag tag="div" style={css(`display:flex;flex-direction:column;gap:14px;order:${j.textOrder}`)}>
                  {j.roomy && <><UiTag tag="span" style={css("font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7a4f80")}>Holistic Pregnancy Support for Every Stage</UiTag></>}
                  <UiTag tag="h2" style={css("margin:0;font-family:var(--garbhika-heading-font);font-weight:500;font-size:clamp(26px,min(4.6vw,6.4vh),64px);line-height:1.06;letter-spacing:-0.03em;color:#0f0014;text-wrap:balance")}>{j.title}</UiTag>
                  <UiTag tag="p" style={css("margin:0;max-width:520px;font-size:clamp(14px,min(1.4vw,2.2vh),18px);line-height:1.6;color:#4d444c")}>{j.body}</UiTag>
                  {j.roomy && <>
                    <UiTag tag="div" style={css("display:flex;flex-wrap:wrap;gap:8px")}>
                      {j.items.map((it, index) => <Fragment key={index}><UiTag tag="span" style={css("padding:8px 14px;border-radius:999px;background:#faf1fa;border:1px solid #efe5ee;font-size:13px;color:#1e1a20")}>{it}</UiTag></Fragment>)}
                    </UiTag>
                  </>}
                </UiTag>
                <UiTag tag="div" style={css(`position:relative;display:grid;place-items:center;height:${j.base}`)}>
                  <UiTag tag="div" style={css(`position:absolute;width:${j.base};aspect-ratio:1;border-radius:999px;border:1px dashed #d0c3cd`)}></UiTag>
                  <UiTag tag="div" style={css(`position:absolute;width:${j.size};aspect-ratio:1;border-radius:999px;background:${j.circle};box-shadow:0 30px 90px rgba(51,13,59,0.28);transition:width .5s cubic-bezier(.2,.7,.2,1), background .6s ease`)}></UiTag>
                  <UiTag tag="div" style={css(`position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;color:${j.ink}`)}>
                    <UiTag tag="span" style={css("font-size:12px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;opacity:0.8")}>{j.kicker}</UiTag>
                    <UiTag tag="span" style={css("font-family:var(--garbhika-heading-font);font-size:clamp(44px,min(11vw,13vh),150px);line-height:0.9;letter-spacing:-0.04em;font-variant-numeric:tabular-nums")}>{j.big}</UiTag>
                    <UiTag tag="span" style={css("font-size:14px;opacity:0.85")}>{j.unit}</UiTag>
                  </UiTag>
                </UiTag>
              </UiTag>
              <UiTag tag="div" style={css("width:100%;max-width:1280px;margin:0 auto;padding:0 24px 28px")}>
                <UiTag tag="div" style={css("display:grid;grid-template-columns:repeat(6,1fr);gap:6px")}>
                  {j.stages.map((s, index) => <Fragment key={index}>
                    <UiTag tag="a" href={routeHref(`#${s.anchor}`)} onClick={s.go} aria-current={s.current ? "step" : undefined} style={css("display:flex;flex-direction:column;gap:8px;text-decoration:none")}>
                      <UiTag tag="span" style={css("height:4px;border-radius:999px;background:#efe5ee;overflow:hidden")}><UiTag tag="span" style={css(`display:block;height:100%;width:${s.fill};background:#330d3b`)}></UiTag></UiTag>
                      <UiTag tag="span" className="home-journey-stage-label" style={css(`font-size:12px;color:${s.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`)}>{s.label}</UiTag>
                    </UiTag>
                  </Fragment>)}
                </UiTag>
              </UiTag>
            </UiTag>
          </UiTag>

          <UiTag tag="section" style={css("background:#0f0014;color:#fff7fd;padding:clamp(80px,10vw,140px) 0")}>
            <UiTag tag="div" style={css("max-width:1280px;margin:0 auto;padding:0 24px")}>
              <UiTag tag="div" style={css("display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:24px;margin-bottom:48px")}>
                <UiTag tag="h2" style={css("margin:0;max-width:720px;font-family:var(--garbhika-heading-font);font-weight:500;font-size:clamp(38px,5.4vw,76px);line-height:1.02;letter-spacing:-0.035em")}>Our Pregnancy <UiTag tag="em" style={css("color:#e9b5ed")}>Wellness</UiTag> Services</UiTag>
                <UiTag tag="a" href={routeHref("Services.dc.html")} style={css("display:inline-flex;align-items:center;gap:8px;flex:none;white-space:nowrap;padding:12px 22px;border-radius:999px;border:1px solid rgba(255,247,253,0.3);color:#fff7fd;font-size:14px;text-decoration:none")} hover={css("background:#fff7fd;color:#0f0014")}>All services <UiTag tag="span" className="material-symbols-outlined" style={css("font-size:16px")}>arrow_forward</UiTag></UiTag>
              </UiTag>
              <UiTag tag="div" style={css("border-bottom:1px solid rgba(255,247,253,0.14)")}>
                {services.map((c, index) => <Fragment key={index}>
                  <UiTag tag="a" href={routeHref(c.href)} onMouseEnter={c.enter} onFocus={c.enter} style={css(`display:grid;grid-template-columns:minmax(48px,90px) minmax(0,1fr) auto;gap:8px 24px;align-items:center;padding:${c.pad};border-top:1px solid rgba(255,247,253,0.14);border-radius:${c.radius};background:${c.bg};color:${c.color};text-decoration:none;transition:background .35s ease, padding .35s ease, border-radius .35s ease, color .35s ease`)}>
                    <UiTag tag="span" style={css("font-family:var(--garbhika-heading-font);font-style:italic;font-size:22px;opacity:0.6")}>{c.n}</UiTag>
                    <UiTag tag="span" style={css("display:flex;flex-direction:column;gap:10px;min-width:0")}>
                      <UiTag tag="span" style={css("font-family:var(--garbhika-heading-font);font-size:clamp(26px,3.6vw,48px);line-height:1.1;letter-spacing:-0.02em")}>{c.heading}</UiTag>
                      {c.open && <><UiTag tag="span" style={css("max-width:620px;font-size:16px;line-height:1.6;opacity:0.8")}>{c.body}</UiTag></>}
                    </UiTag>
                    <UiTag tag="span" style={css(`display:grid;place-items:center;width:56px;height:56px;border-radius:999px;border:1px solid ${c.arrowBorder};background:${c.arrowBg};color:${c.arrowColor};transition:all .35s ease`)}><UiTag tag="span" className="material-symbols-outlined" style={css(`transform:rotate(${c.rot});transition:transform .35s ease`)}>arrow_forward</UiTag></UiTag>
                  </UiTag>
                </Fragment>)}
              </UiTag>
            </UiTag>
          </UiTag>

          <UiTag tag="section" data-v="stats" style={css("background:#e9b5ed;color:#0f0014;padding:clamp(64px,8vw,110px) 0")}>
            <UiTag tag="div" style={css("max-width:1280px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:32px")}>
              {stats.map((s, index) => <Fragment key={index}>
                <UiTag tag="div" style={css("display:flex;flex-direction:column;gap:6px;padding-top:18px;border-top:2px solid #0f0014")}>
                  <UiTag tag="span" style={css("font-family:var(--garbhika-heading-font);font-size:clamp(56px,7vw,96px);line-height:1;letter-spacing:-0.04em;font-variant-numeric:tabular-nums")}>{s.value}</UiTag>
                  <UiTag tag="span" style={css("font-size:15px;font-weight:500")}>{s.label}</UiTag>
                </UiTag>
              </Fragment>)}
            </UiTag>
          </UiTag>

          <UiTag tag="section" style={css("background:#fff7fd;padding:clamp(80px,10vw,140px) 0")}>
            <UiTag tag="div" style={css("max-width:1280px;margin:0 auto;padding:0 24px")}>
              <UiTag tag="span" style={css("display:block;margin-bottom:28px;font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7a4f80")}>Why Garbhika?</UiTag>
              <UiTag tag="blockquote" data-v="quote" style={css("margin:0 0 72px;font-family:var(--garbhika-heading-font);font-weight:400;font-style:italic;font-size:clamp(34px,5.4vw,80px);line-height:1.08;letter-spacing:-0.03em;color:#0f0014;text-wrap:balance")}>“Garbhika gave me a village I didn’t know I was missing during my first pregnancy.”<UiTag tag="span" style={css("display:block;margin-top:24px;font-family:var(--garbhika-body-font);font-style:normal;font-size:15px;letter-spacing:0;color:#4d444c")}>— Kavya R., First-time mother</UiTag></UiTag>
              <UiTag tag="div" style={css("display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0")}>
                {diffs.map((d, index) => <Fragment key={index}>
                  <UiTag tag="div" style={css("display:flex;flex-direction:column;gap:18px;padding:28px 28px 32px 0;border-top:1px solid #d0c3cd")}>
                    <UiTag tag="span" style={css("display:grid;place-items:center;width:52px;height:52px;border-radius:999px;background:#0f0014;color:#e9b5ed")}><UiTag tag="span" className="material-symbols-outlined">{d.icon}</UiTag></UiTag>
                    <UiTag tag="span" style={css("font-size:18px;line-height:1.5;color:#1e1a20")}>{d.t}</UiTag>
                  </UiTag>
                </Fragment>)}
              </UiTag>
            </UiTag>
          </UiTag>

          <UiTag tag="section" style={css("background:#faf1fa;padding:clamp(80px,10vw,120px) 0;border-top:1px solid #efe5ee")}>
            <UiTag tag="div" style={css("max-width:1280px;margin:0 auto;padding:0 24px")}>
              <UiTag tag="div" style={css("display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:24px;margin-bottom:36px")}>
                <UiTag tag="div" style={css("max-width:620px;display:flex;flex-direction:column;gap:14px")}>
                  <UiTag tag="h2" style={css("margin:0;font-family:var(--garbhika-heading-font);font-weight:500;font-size:clamp(34px,4.4vw,56px);line-height:1.08;letter-spacing:-0.03em;color:#0f0014")}>Learn More About Pregnancy</UiTag>
                  <UiTag tag="p" style={css("margin:0;font-size:17px;line-height:1.65;color:#4d444c")}>From first trimester symptoms and pregnancy diet to prenatal yoga, Garbh Sanskar and birth preparation, our <UiTag tag="a" href={routeHref("Resources.dc.html")}>educational resources</UiTag> help you explore important pregnancy topics.</UiTag>
                </UiTag>
                <UiTag tag="a" href={routeHref("Resources.dc.html")} style={css("display:inline-flex;align-items:center;gap:8px;flex:none;white-space:nowrap;padding:12px 22px;border-radius:999px;background:#0f0014;color:#fff;font-size:14px;text-decoration:none")} hover={css("background:#330d3b;color:#fff")}>Resources <UiTag tag="span" className="material-symbols-outlined" style={css("font-size:16px")}>arrow_forward</UiTag></UiTag>
              </UiTag>
              <UiTag tag="div" style={css("display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px")}>
                {articles.map((r, index) => <Fragment key={index}>
                  <UiTag tag="a" href={routeHref("Resources.dc.html")} style={css("position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:420px;border-radius:28px;overflow:hidden;text-decoration:none;transition:transform .35s ease")} hover={css("transform:translateY(-6px)")}>
                    <UiTag tag="img" src={r.image} alt={r.title} loading="lazy" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />
                    <UiTag tag="span" style={css("position:absolute;inset:0;background:linear-gradient(to top,rgba(15,0,20,0.9),rgba(15,0,20,0.05) 65%)")}></UiTag>
                    <UiTag tag="span" style={css("position:relative;display:flex;flex-direction:column;gap:10px;padding:26px")}>
                      <UiTag tag="span" style={css("font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#e9b5ed")}>{r.category} · {r.readTime}</UiTag>
                      <UiTag tag="span" style={css("font-family:var(--garbhika-heading-font);font-size:24px;line-height:1.25;color:#fff7fd")}>{r.title}</UiTag>
                    </UiTag>
                  </UiTag>
                </Fragment>)}
              </UiTag>
            </UiTag>
          </UiTag>

          <UiTag tag="section" style={css("position:relative;background:#330d3b;color:#fff7fd;padding:clamp(72px,9vw,120px) 0 clamp(80px,10vw,130px);overflow:hidden")}>
            <UiTag tag="div" aria-hidden="true" data-v="marquee2" style={css("display:flex;width:max-content;gap:48px;font-family:var(--garbhika-heading-font);font-size:clamp(64px,11vw,170px);line-height:1;letter-spacing:-0.04em;white-space:nowrap;color:#fff7fd")}>
              <UiTag tag="span">Begin Your Garbhika Journey</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span" style={css("font-style:italic;color:#e9b5ed")}>Begin Your Garbhika Journey</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag>
              <UiTag tag="span">Begin Your Garbhika Journey</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag><UiTag tag="span" style={css("font-style:italic;color:#e9b5ed")}>Begin Your Garbhika Journey</UiTag><UiTag tag="span" style={css("color:#e9b5ed")}>✦</UiTag>
            </UiTag>
            <UiTag tag="div" style={css("max-width:1280px;margin:56px auto 0;padding:0 24px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:32px")}>
              <UiTag tag="p" style={css("margin:0;max-width:580px;font-size:19px;line-height:1.65;color:rgba(255,247,253,0.82)")}>Whether you're preparing for pregnancy or already navigating your first, second or third trimester, Garbhika is designed to support your journey with education, expert guidance and wellbeing-focused services.</UiTag>
              <UiTag tag="a" href={routeHref("Book.dc.html")} style={css("display:inline-flex;align-items:center;gap:10px;flex:none;white-space:nowrap;padding:20px 34px;border-radius:999px;background:#e9b5ed;color:#0f0014;font-size:17px;font-weight:600;text-decoration:none;transition:transform .25s ease")} hover={css("transform:scale(1.04);color:#0f0014")}>Book a Consultation <UiTag tag="span" className="material-symbols-outlined" style={css("font-size:20px")}>arrow_forward</UiTag></UiTag>
            </UiTag>
          </UiTag>
        </UiTag>
        <Footer />
      </div>
    );
  }
}
