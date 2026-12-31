import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const QUOTE_WORDS = [
  { text: 'Every', accent: '' },
  { text: 'ending', accent: '' },
  { text: 'brings', accent: '' },
  { text: 'a', accent: '' },
  { text: 'new', accent: 'accent-gold' },
  { text: 'beginning.', accent: 'accent-gold' },
  { text: 'Every', accent: '' },
  { text: 'new', accent: '' },
  { text: 'year', accent: '' },
  { text: 'brings', accent: '' },
  { text: 'endless', accent: 'accent-cyan' },
  { text: 'possibilities.', accent: 'accent-cyan' },
];

const MILESTONES = [
  {
    index: '01 · RELEASE',
    title: 'Honor What Was',
    desc: 'Let every lesson of 2026 crystallize into quiet wisdom, leaving room for lighter horizons ahead.',
  },
  {
    index: '02 · IGNITE',
    title: 'Step Into Presence',
    desc: 'Meet this midnight with fearless clarity — your craft, your curiosity, and your joy fully awake.',
  },
  {
    index: '03 · ASCEND',
    title: 'Architect 2027',
    desc: 'Shape bold chapters with intention, turning fleeting sparks into lasting moments worth remembering.',
  },
];

export default function BeginningsSection({ reducedMotion }) {
  const sectionRef = useRef(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const ctx = gsap.context(() => {
      const words = sectionRef.current.querySelectorAll('.manifesto-word');
      const nodes = sectionRef.current.querySelectorAll('.milestone-node');

      if (reducedMotion) {
        gsap.set(words, { opacity: 1, y: 0, filter: 'blur(0px)' });
        gsap.set(nodes, { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        words,
        { opacity: 0.14, y: 34, filter: 'blur(6px)' },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          stagger: 0.08,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current.querySelector('.manifesto-quote'),
            start: 'top 82%',
            end: 'bottom 52%',
            scrub: 0.7,
          },
        }
      );

      gsap.fromTo(
        nodes,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.16,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current.querySelector('.beginnings-timeline'),
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="beginnings"
      ref={sectionRef}
      className="stage-section beginnings-section"
      aria-label="New Beginnings"
    >
      <div className="section-inner manifesto-wrap">
        <span className="eyebrow">Chapter 03 · New Beginnings</span>

        <h2 className="manifesto-quote">
          {QUOTE_WORDS.map((w, i) => (
            <span key={i} className={`manifesto-word ${w.accent}`}>
              {w.text}
            </span>
          ))}
        </h2>

        <div className="beginnings-timeline">
          {MILESTONES.map((m) => (
            <article key={m.index} className="milestone-node glass-panel">
              <div className="milestone-index">
                <span className="milestone-dot" aria-hidden="true" />
                {m.index}
              </div>
              <h3 className="milestone-title">{m.title}</h3>
              <p className="milestone-desc">{m.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
