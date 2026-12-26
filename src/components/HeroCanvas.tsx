'use client';

import React, { useEffect, useRef } from 'react';
import { useApp } from './AppProviders';

export function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useApp();
  const themeRef = useRef(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    function drawSoccerBall(x: number, y: number, radius: number, angle: number, isDark: boolean) {
      if (!ctx) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Subtle frosted rim ring (no glow)
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.10)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Ball body
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = isDark ? '#10B981' : '#0A1016';
      ctx.stroke();

      // Center pentagon
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(a) * radius * 0.44;
        const py = Math.sin(a) * radius * 0.44;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isDark ? '#059669' : '#0A1016';
      ctx.fill();

      // Seam lines
      ctx.strokeStyle = isDark ? '#059669' : '#0A1016';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.44, Math.sin(a) * radius * 0.44);
        ctx.lineTo(Math.cos(a) * radius * 0.96, Math.sin(a) * radius * 0.96);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawStriker(cx: number, cy: number, scale: number, tSec: number, isDark: boolean) {
      if (!ctx) return;
      const kickSwing = Math.sin(tSec * 2.1) * 0.16;
      const bob = Math.sin(tSec * 2.1) * 4;
      const figColor = isDark ? 'rgba(248, 250, 252, 0.24)' : 'rgba(10, 16, 22, 0.20)';
      const accentColor = isDark ? 'rgba(52, 211, 153, 0.55)' : 'rgba(16, 185, 129, 0.48)';

      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.scale(scale, scale);

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(10, 55, 58 + i * 14, -0.35 + kickSwing, 0.65 + kickSwing);
        ctx.stroke();
      }

      ctx.strokeStyle = figColor;
      ctx.fillStyle = figColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.arc(8, -88, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(4, -62);
      ctx.lineTo(-10, 8);
      ctx.stroke();

      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(-42, -26);
      ctx.lineTo(-60, -6);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(8, -52);
      ctx.lineTo(44, -36);
      ctx.lineTo(62, -52);
      ctx.stroke();

      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.lineTo(-34, 68);
      ctx.lineTo(-44, 122);
      ctx.stroke();

      ctx.save();
      ctx.translate(-4, 10);
      ctx.rotate(kickSwing);
      ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.42)' : 'rgba(16, 185, 129, 0.36)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(38, 36);
      ctx.lineTo(74, 18);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = accentColor;
      for (let r = -56; r <= 6; r += 11) {
        for (let c = -12; c <= 10; c += 11) {
          ctx.beginPath();
          ctx.arc(c, r, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawGoalkeeper(cx: number, cy: number, scale: number, tSec: number, isDark: boolean) {
      if (!ctx) return;
      const dive = Math.sin(tSec * 1.8 + 1.1) * 7;
      const figColor = isDark ? 'rgba(248, 250, 252, 0.24)' : 'rgba(10, 16, 22, 0.20)';
      const accentColor = isDark ? 'rgba(52, 211, 153, 0.52)' : 'rgba(16, 185, 129, 0.44)';

      ctx.save();
      ctx.translate(cx, cy + dive);
      ctx.scale(scale, scale);

      const grad = ctx.createLinearGradient(80, -140, -60, 100);
      grad.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.08)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(90, -160);
      ctx.lineTo(-10, -160);
      ctx.lineTo(-90, 140);
      ctx.lineTo(70, 140);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(45, -40);
      ctx.lineTo(105, -20);
      ctx.moveTo(35, 15);
      ctx.lineTo(95, 35);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = figColor;
      ctx.fillStyle = figColor;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.arc(-44, -46, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(-30, -34);
      ctx.lineTo(28, 6);
      ctx.stroke();

      ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.46)' : 'rgba(16, 185, 129, 0.38)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-26, -34);
      ctx.lineTo(-76, -64);
      ctx.lineTo(-102, -78);
      ctx.stroke();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(-104, -80, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = figColor;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(30, 8);
      ctx.lineTo(72, 34);
      ctx.lineTo(94, 72);
      ctx.moveTo(26, 12);
      ctx.lineTo(54, 54);
      ctx.lineTo(78, 92);
      ctx.stroke();

      ctx.restore();
    }

    function draw(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const tSec = time * 0.001;
      const isDark = themeRef.current === 'dark';
      const isMobile = width < 768;

      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.13)' : 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 1.2;

      ctx.strokeRect(width * 0.04, height * 0.08, width * 0.92, height * 0.84);

      ctx.beginPath();
      ctx.moveTo(width * 0.5, height * 0.08);
      ctx.lineTo(width * 0.5, height * 0.92);
      ctx.stroke();

      const centerR = Math.min(width, height) * 0.18 + Math.sin(tSec * 1.2) * 3;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, centerR, 0, Math.PI * 2);
      ctx.stroke();

      const boxW = width * 0.12;
      const boxH = height * 0.44;
      ctx.strokeRect(width * 0.04, height * 0.28, boxW, boxH);
      ctx.strokeRect(width * 0.96 - boxW, height * 0.28, boxW, boxH);
      ctx.beginPath();
      ctx.arc(width * 0.04 + boxW, height * 0.5, height * 0.1, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width * 0.96 - boxW, height * 0.5, height * 0.1, Math.PI / 2, -Math.PI / 2);
      ctx.stroke();
      ctx.restore();

      if (!isMobile) {
        const figScale = Math.min(width / 1280, 1.05);
        drawStriker(width * 0.13, height * 0.56, figScale, tSec, isDark);
        drawGoalkeeper(width * 0.86, height * 0.52, figScale, tSec, isDark);
      }

      const nodes = [
        { x: width * 0.18, y: height * 0.64, label: 'FWD' },
        { x: width * 0.34, y: height * 0.24, label: 'MID' },
        { x: width * 0.66, y: height * 0.76, label: 'DEF' },
        { x: width * 0.8, y: height * 0.34, label: 'GK' },
      ];

      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.32)' : 'rgba(16, 185, 129, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      ctx.quadraticCurveTo(width * 0.5, height * 0.12, nodes[3].x, nodes[3].y);
      ctx.moveTo(nodes[1].x, nodes[1].y);
      ctx.quadraticCurveTo(width * 0.5, height * 0.88, nodes[2].x, nodes[2].y);
      ctx.stroke();
      ctx.restore();

      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 7.5, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.10)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(n.x, n.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#10B981';
        ctx.fill();

        if (!isMobile) {
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = isDark ? 'rgba(248,250,252,0.55)' : 'rgba(10,16,22,0.45)';
          ctx.fillText(n.label, n.x + 10, n.y + 3);
        }
      });

      const prog = (tSec * 0.18) % 1;
      const bx =
        (1 - prog) * (1 - prog) * nodes[0].x +
        2 * (1 - prog) * prog * (width * 0.5) +
        prog * prog * nodes[3].x;
      const by =
        (1 - prog) * (1 - prog) * nodes[0].y +
        2 * (1 - prog) * prog * (height * 0.12) +
        prog * prog * nodes[3].y;

      drawSoccerBall(bx, by, isMobile ? 7.5 : 10, tSec * 3.5, isDark);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    }

    function resize() {
      if (!canvas || !canvas.parentElement || !ctx) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) draw(0);
    }

    resize();
    window.addEventListener('resize', resize);
    if (!reducedMotion) rafId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="heroPitchCanvas"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
