import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    primaryColor: '#f8fafc',
    primaryTextColor: '#0f172a',
    primaryBorderColor: '#cbd5e1',
    lineColor: '#334155',
    secondaryColor: '#e2e8f0',
    tertiaryColor: '#f1f5f9'
  },
  securityLevel: 'loose',
});

export default function Mermaid({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    
    const renderChart = async () => {
      if (ref.current && chart) {
        try {
          const id = 'mermaid-svg-' + Math.random().toString(36).substring(7);
          const { svg } = await mermaid.render(id, chart);
          if (isMounted && ref.current) {
            ref.current.innerHTML = svg;
          }
        } catch (e) {
          console.error("Mermaid rendering error", e);
          if (isMounted && ref.current) {
            ref.current.innerHTML = `<div class="text-red-500 p-4 border border-red-200 rounded bg-red-50">Error rendering diagram</div>`;
          }
        }
      }
    };

    renderChart();

    return () => {
      isMounted = false;
    };
  }, [chart]);

  return <div ref={ref} className="mermaid-container flex justify-center my-8 overflow-x-auto" />;
}
