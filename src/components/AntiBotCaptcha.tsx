import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

type Point = { x: number; y: number };
type Segment = { from: number; to: number; cp: Point };

const DOT_RADIUS = 8;
const HIT_RADIUS = 24; 
const GRID_SIZE = 360; 
const PADDING = 60;
const SPACING = 120;

const getDotPos = (i: number): Point => {
  const row = Math.floor(i / 3);
  const col = i % 3;
  return {
    x: PADDING + col * SPACING,
    y: PADDING + row * SPACING
  };
};

const getDistance = (p1: Point, p2: Point) => {
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
};

const getPointToLineDistance = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const den = Math.sqrt(dx * dx + dy * dy);
  if (den === 0) return getDistance(p, a);
  const num = Math.abs(dx * (p.y - a.y) - dy * (p.x - a.x));
  return num / den;
};

const computeControlPoint = (a: Point, b: Point, path: Point[]) => {
  if (path.length === 0) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  
  let maxDist = -1;
  let maxPoint = path[0];
  
  for (const p of path) {
    const dist = getPointToLineDistance(p, a, b);
    if (dist > maxDist) {
      maxDist = dist;
      maxPoint = p;
    }
  }
  
  if (maxDist < 5) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  
  return {
    x: 2 * maxPoint.x - 0.5 * a.x - 0.5 * b.x,
    y: 2 * maxPoint.y - 0.5 * a.y - 0.5 * b.y
  };
};

export interface AntiBotCaptchaProps {
  onSuccess?: () => void;
  onFailure?: () => void;
  className?: string;
}

export function AntiBotCaptcha({ onSuccess, onFailure, className = '' }: AntiBotCaptchaProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  
  const [state, setState] = useState<'IDLE' | 'SHOWING_CHALLENGE' | 'WAITING_INPUT' | 'DRAWING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [challenge, setChallenge] = useState<{ pattern: number[], segments: Segment[] } | null>(null);
  const [pattern, setPattern] = useState<number[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [pointerPos, setPointerPos] = useState<Point | null>(null);
  const [timeLeft, setTimeLeft] = useState(5);
  
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startChallenge = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (timerRef.current) clearInterval(timerRef.current);

    const length = Math.floor(Math.random() * 3) + 4; // 4 to 6
    const available = [0,1,2,3,4,5,6,7,8];
    const challengePattern: number[] = [];
    
    let current = available.splice(Math.floor(Math.random() * available.length), 1)[0];
    challengePattern.push(current);
    
    for (let i = 1; i < length; i++) {
        const nextIdx = Math.floor(Math.random() * available.length);
        const next = available.splice(nextIdx, 1)[0];
        challengePattern.push(next);
    }
    
    const challengeSegments: Segment[] = [];
    for (let i = 0; i < challengePattern.length - 1; i++) {
        const fromId = challengePattern[i];
        const toId = challengePattern[i+1];
        const a = getDotPos(fromId);
        const b = getDotPos(toId);
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const devX = (Math.random() - 0.5) * 120;
        const devY = (Math.random() - 0.5) * 120;
        challengeSegments.push({
            from: fromId,
            to: toId,
            cp: { x: midX + devX, y: midY + devY }
        });
    }
    
    setChallenge({ pattern: challengePattern, segments: challengeSegments });
    setPattern(challengePattern);
    setSegments(challengeSegments);
    setState('SHOWING_CHALLENGE');
    setTimeLeft(5);
    
    timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
            if (prev <= 1) {
                clearInterval(timerRef.current!);
                setState('WAITING_INPUT');
                setPattern([]);
                setSegments([]);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
  };

  const getPointerPos = (e: React.PointerEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (state === 'SHOWING_CHALLENGE') return; 
    if (state === 'SUCCESS' || state === 'ERROR') return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    const pos = getPointerPos(e);
    for (let i = 0; i < 9; i++) {
      const dot = getDotPos(i);
      if (getDistance(pos, dot) < HIT_RADIUS) {
        setState('DRAWING');
        setIsDrawing(true);
        setPattern([i]);
        setSegments([]);
        setCurrentPath([pos]);
        setPointerPos(pos);
        (e.target as Element).setPointerCapture(e.pointerId);
        break;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    const pos = getPointerPos(e);
    setPointerPos(pos);
    
    setCurrentPath(prev => {
      if (prev.length === 0) return [pos];
      const last = prev[prev.length - 1];
      if (getDistance(last, pos) > 5) {
        return [...prev, pos];
      }
      return prev;
    });

    for (let i = 0; i < 9; i++) {
      if (!pattern.includes(i)) {
        const dot = getDotPos(i);
        if (getDistance(pos, dot) < HIT_RADIUS) {
          const lastDotId = pattern[pattern.length - 1];
          const lastDot = getDotPos(lastDotId);
          
          const cpPath = [...currentPath, pos];
          let cp = computeControlPoint(lastDot, dot, cpPath);
          
          if (challenge) {
            const segIndex = pattern.length - 1;
            if (segIndex < challenge.pattern.length - 1) {
              const expectedFrom = challenge.pattern[segIndex];
              const expectedTo = challenge.pattern[segIndex + 1];
              if (lastDotId === expectedFrom && i === expectedTo) {
                 cp = challenge.segments[segIndex].cp;
              }
            }
          }
          
          setSegments(prev => [...prev, { from: lastDotId, to: i, cp }]);
          setPattern(prev => [...prev, i]);
          setCurrentPath([pos]);
          
          if (navigator.vibrate) navigator.vibrate(20);
          break;
        }
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setPointerPos(null);
    setCurrentPath([]);
    (e.target as Element).releasePointerCapture(e.pointerId);
    
    if (challenge) {
      if (pattern.join(',') === challenge.pattern.join(',')) {
        setState('SUCCESS');
        onSuccess?.();
      } else {
        setState('ERROR');
        onFailure?.();
      }
      timeoutRef.current = setTimeout(() => {
        setState('IDLE');
        setPattern([]);
        setSegments([]);
        setChallenge(null);
      }, 2000);
    } else {
        setState('IDLE');
        setPattern([]);
        setSegments([]);
    }
  };

  const getColor = () => {
    if (state === 'SUCCESS') return '#4A6040';
    if (state === 'ERROR') return '#8A4A4A';
    if (state === 'SHOWING_CHALLENGE') return '#D69E2E'; 
    return '#5A5A40';
  };

  const getMessage = () => {
    switch (state) {
      case 'IDLE': return 'Press "Start Challenge" to begin';
      case 'SHOWING_CHALLENGE': return `Memorize the pattern... ${timeLeft}s`;
      case 'WAITING_INPUT': return 'Draw the pattern you saw';
      case 'DRAWING': return 'Release to verify';
      case 'SUCCESS': return 'Human verified successfully';
      case 'ERROR': return 'Verification failed';
    }
  };

  const color = getColor();

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
        <motion.div 
          animate={state === 'ERROR' ? { x: [-10, 10, -10, 10, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="relative bg-[#F2EFDF] rounded-[60px] shadow-sm flex items-center justify-center border border-[#E8E2D0]"
          style={{ width: GRID_SIZE + 40, height: GRID_SIZE + 40 }}
        >
          <svg
            ref={svgRef}
            width={GRID_SIZE}
            height={GRID_SIZE}
            className="touch-none overflow-visible"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {segments.map((seg, i) => {
              const a = getDotPos(seg.from);
              const b = getDotPos(seg.to);
              const cp = seg.cp;
              const isChallenge = state === 'SHOWING_CHALLENGE';
              const delay = isChallenge ? i * 0.5 : 0;
              const duration = isChallenge ? 0.5 : 0.15;
              
              return (
                <motion.path
                  key={`seg-${state}-${i}`}
                  d={`M ${a.x} ${a.y} Q ${cp.x} ${cp.y} ${b.x} ${b.y}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={8}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration, delay, ease: "easeInOut" }}
                />
              );
            })}

            {isDrawing && pattern.length > 0 && pointerPos && (
              (() => {
                const a = getDotPos(pattern[pattern.length - 1]);
                const b = pointerPos;
                const cp = computeControlPoint(a, b, [...currentPath, pointerPos]);
                return (
                  <path
                    d={`M ${a.x} ${a.y} Q ${cp.x} ${cp.y} ${b.x} ${b.y}`}
                    fill="none"
                    stroke={color}
                    strokeWidth={8}
                    strokeLinecap="round"
                    className="opacity-60"
                  />
                );
              })()
            )}

            {Array.from({ length: 9 }).map((_, i) => {
              const pos = getDotPos(i);
              const isActive = pattern.includes(i);
              const isLast = pattern[pattern.length - 1] === i;
              const isChallenge = state === 'SHOWING_CHALLENGE';
              const delay = isChallenge && isActive ? pattern.indexOf(i) * 0.5 : 0;

              return (
                <g key={`dot-${i}`}>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={HIT_RADIUS}
                    fill="transparent"
                  />
                  
                  {isActive && (
                    <motion.circle
                      cx={pos.x}
                      cy={pos.y}
                      r={20}
                      fill="none"
                      stroke={color}
                      strokeWidth={2}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 0.2 }}
                      transition={{ duration: 0.2, delay }}
                    />
                  )}
                  
                  <motion.circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isActive ? DOT_RADIUS * 1.2 : DOT_RADIUS}
                    initial={false}
                    animate={{ 
                      fill: isActive ? color : '#D1CAB0',
                      scale: isLast && !isChallenge ? 1.2 : 1
                    }}
                    transition={{ duration: 0.2, delay }}
                  />
                  
                  <AnimatePresence>
                    {(isChallenge || isDrawing) && isActive && (
                      <motion.circle
                        key={`ripple-${state}-${i}-${pattern.indexOf(i)}`}
                        cx={pos.x}
                        cy={pos.y}
                        r={HIT_RADIUS * 0.8}
                        fill="none"
                        stroke={color}
                        strokeWidth={3}
                        initial={{ scale: 0.5, opacity: 0.8 }}
                        animate={{ scale: 1.5, opacity: 0 }}
                        transition={{ duration: 0.5, delay, ease: "easeOut" }}
                      />
                    )}
                  </AnimatePresence>
                </g>
              );
            })}
          </svg>

          <div className="absolute bottom-8 text-center left-0 right-0 pointer-events-none">
            <motion.p 
              key={state}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-sm font-sans tracking-tight italic transition-colors ${
                state === 'ERROR' ? 'text-[#8A4A4A]' : 
                state === 'SHOWING_CHALLENGE' ? 'text-[#D69E2E]' :
                state === 'SUCCESS' ? 'text-[#4A6040]' : 'text-[#4A4A3A] opacity-70'
              }`}
            >
              {getMessage()}
            </motion.p>
          </div>
        </motion.div>

        <div className="mt-8 text-center min-h-[5rem]">
          {state === 'IDLE' && (
             <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={startChallenge}
                className="px-6 py-3 bg-[#5A5A40] text-[#FDFBF7] font-sans font-bold text-sm tracking-widest uppercase rounded-full hover:bg-[#4A4A3A] transition-colors shadow-sm cursor-pointer"
             >
                Start Challenge
             </motion.button>
          )}

          {state === 'SUCCESS' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[#4A6040] font-sans font-medium text-lg flex items-center justify-center gap-2"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
              Access Granted
            </motion.div>
          )}

           {state === 'ERROR' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[#8A4A4A] font-sans font-medium text-lg flex flex-col items-center justify-center gap-2"
            >
              <div className="flex items-center gap-2">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="15" y1="9" x2="9" y2="15"></line>
                  <line x1="9" y1="9" x2="15" y2="15"></line>
                </svg>
                Access Denied
              </div>
            </motion.div>
          )}
        </div>
    </div>
  );
}
