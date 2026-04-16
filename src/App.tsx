/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { 
  LayoutDashboard, 
  FileText, 
  Settings, 
  Download, 
  FileDown, 
  UserCircle,
  Search,
  Loader2,
  Briefcase,
  BarChart3,
  Globe,
  Sliders,
  Activity,
  Users,
  GitMerge,
  Database,
  Info,
  LogOut,
  LogIn
} from 'lucide-react';
import Mermaid from './components/Mermaid';
import { auth, googleProvider } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [targets, setTargets] = useState('');
  const [category, setCategory] = useState('');
  const [framework, setFramework] = useState('');
  const [audience, setAudience] = useState('');
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isGenerating, setIsGenerating] = useState(false);
  const [intelData, setIntelData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSizingDesc, setShowSizingDesc] = useState(false);
  const [savedReports, setSavedReports] = useState<any[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  
  // Settings State
  const [reportLanguage, setReportLanguage] = useState('English');
  const [reportTone, setReportTone] = useState('Professional / Authoritative');
  const [dataComplexity, setDataComplexity] = useState('Standard Executive Summary');
  const [saveSettingsSuccess, setSaveSettingsSuccess] = useState(false);

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);
    });
    
    // Load saved reports
    const saved = localStorage.getItem('apex_saved_reports');
    if (saved) {
      try {
        setSavedReports(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved reports", e);
      }
    }

    // Load settings
    const savedConfig = localStorage.getItem('apex_settings_config');
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        if (config.reportLanguage) setReportLanguage(config.reportLanguage);
        if (config.reportTone) setReportTone(config.reportTone);
        if (config.dataComplexity) setDataComplexity(config.dataComplexity);
      } catch (e) {
        console.error("Failed to parse saved settings", e);
      }
    }
    
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Error signing in with Google", error);
      setAuthError(error.message || "Failed to sign in. Please check your Firebase configuration.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out", error);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targets || !category || !framework || !audience) return;
    
    setIsGenerating(true);
    setError(null);
    setIsSaved(false);
    
    try {
      const prompt = `
You are the "Apex Intelligence Suite," a dual-capability Enterprise AI.
Deliver a deeply researched Market Intelligence Report based on real-time data.

Parameters:
Target(s): ${targets}
Category: ${category}
Framework: ${framework}
Audience: ${audience}

Report Settings:
Language: Generate the entire report content (including all JSON property descriptions) natively in ${reportLanguage}.
Tone: ${reportTone}. Keep this tone consistent throughout the Executive Report and descriptions.
Data Complexity: ${dataComplexity}. Adapt the depth and granularity of the generated data accordingly.

Instructions:
1. Use Google Search to find real, current data for the target(s).
2. Executive Report: Write in a professional, authoritative tone using Markdown. Use bullet points, bold text, and clear indentations for readability. Keep it concise (max 3 paragraphs) to avoid truncation. Include citations at the end.
   - CRITICAL: If the Audience is "retail investors" or similar, you MUST include a section on stock price projections, technical analysis, and price targets.
3. Market Models: Provide real TAM, SAM, and SOM sizes as numeric values (e.g., in USD billions) for a chart, along with short descriptions.
4. Financial Report: Provide historical or projected revenue and profit data in explicit USD Billions (as numbers) for the last/next 4 quarters or years. If there are multiple target companies, provide a separate financial data array for EACH company respectively.
5. Network Analysis: 
   - Supply Chain: Mermaid.js flowchart. Highlight chokepoints in RED (style NodeID fill:#fee2e2,stroke:#ef4444). Keep diagrams concise.
   - M&A Graph: Mermaid.js graph for acquisitions/partnerships. Keep diagrams concise.
   - Talent: Recent executive/engineering movements.
6. Zero Hallucination: Every metric must be real.
7. CRITICAL JSON FORMATTING: Ensure all string values in the JSON output, especially Markdown and Mermaid code, use explicit '\\n' for newlines and escape all double quotes. Do not output raw unescaped newlines inside JSON strings.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          maxOutputTokens: 8192,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveReport: { type: Type.STRING },
              marketModels: {
                type: Type.OBJECT,
                properties: {
                  sizingChart: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        value: { type: Type.NUMBER },
                        description: { type: Type.STRING }
                      }
                    }
                  },
                  financialReport: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        company: { type: Type.STRING },
                        data: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              period: { type: Type.STRING },
                              revenue: { type: Type.NUMBER },
                              profit: { type: Type.NUMBER }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              },
              networkAnalysis: {
                type: Type.OBJECT,
                properties: {
                  supplyChainMermaid: { type: Type.STRING },
                  maMermaid: { type: Type.STRING },
                  talentSignals: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        movement: { type: Type.STRING },
                        details: { type: Type.STRING }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (response.text) {
        let rawText = response.text.trim();
        if (rawText.startsWith('```json')) {
          rawText = rawText.substring(7);
        } else if (rawText.startsWith('```')) {
          rawText = rawText.substring(3);
        }
        if (rawText.endsWith('```')) {
          rawText = rawText.substring(0, rawText.length - 3);
        }
        rawText = rawText.trim();

        try {
          setIntelData(JSON.parse(rawText));
          setActiveTab('dashboard');
        } catch (parseError) {
          console.error("JSON parse error:", parseError);
          console.log("Raw text from AI:", rawText);
          setError("Failed to parse the generated report. The AI returned invalid JSON. This usually happens if the response is too long and gets cut off. Please try again.");
        }
      } else {
        setError("Failed to generate report. No content returned.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportWord = () => {
    if (!intelData) return alert("Please generate a report first.");
    
    // QuickChart URLs for dynamic image generation in word doc
    const chartConfigMarket = {
      type: 'bar',
      data: {
        labels: intelData.marketModels?.sizingChart?.map((i:any) => i.name) || [],
        datasets: [{ label: 'Value', data: intelData.marketModels?.sizingChart?.map((i:any) => i.value) || [], backgroundColor: '#0D9488' }]
      }
    };
    
    const qUrlMarket = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfigMarket))}&w=600&h=300`;

    const getFinancialHtml = () => {
      const fr = intelData.marketModels?.financialReport;
      if (!fr || !Array.isArray(fr) || fr.length === 0) return '';
      
      const isNewFormat = !!fr[0].company;

      if (isNewFormat) {
        return fr.map((comp: any) => {
          const chartCfg = {
            type: 'line',
            data: {
              labels: comp.data?.map((i:any) => i.period) || [],
              datasets: [
                { label: 'Revenue', data: comp.data?.map((i:any) => i.revenue) || [], borderColor: '#2563EB', fill: false },
                { label: 'Profit', data: comp.data?.map((i:any) => i.profit) || [], borderColor: '#0D9488', fill: false }
              ]
            }
          };
          const qUrl = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartCfg))}&w=600&h=300`;
          return `
            <h3 style="color: #1e293b;">${comp.company} Financials (USD Billions)</h3>
            <img src="${qUrl}" alt="${comp.company} Financial Report Chart" style="max-width:600px; display: block; margin-bottom: 20px;" />
            <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; text-align: left;">
              <tr style="background-color: #f1f5f9;"><th>Period</th><th>Revenue</th><th>Profit</th></tr>
              ${comp.data?.map((item: any) => `<tr><td><strong>${item.period}</strong></td><td>$${item.revenue}B</td><td>$${item.profit}B</td></tr>`).join('') || ''}
            </table>
            <br>
          `;
        }).join('');
      } else {
        const chartCfg = {
          type: 'line',
          data: {
            labels: fr.map((i:any) => i.period) || [],
            datasets: [
              { label: 'Revenue', data: fr.map((i:any) => i.revenue) || [], borderColor: '#2563EB', fill: false },
              { label: 'Profit', data: fr.map((i:any) => i.profit) || [], borderColor: '#0D9488', fill: false }
            ]
          }
        };
        const qUrl = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartCfg))}&w=600&h=300`;
        return `
          <img src="${qUrl}" alt="Financial Report Chart" style="max-width:600px; display: block; margin-bottom: 20px;" />
          <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; text-align: left;">
            <tr style="background-color: #f1f5f9;"><th>Period</th><th>Revenue</th><th>Profit</th></tr>
            ${fr.map((item: any) => `<tr><td><strong>${item.period}</strong></td><td>$${item.revenue}B</td><td>$${item.profit}B</td></tr>`).join('') || ''}
          </table>
          <br>
        `;
      }
    };

    const encodeMermaid = (chart: string) => {
      if (!chart) return '';
      let cleaned = chart.trim();
      if (cleaned.startsWith('```mermaid')) cleaned = cleaned.substring(10);
      else if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
      if (cleaned.endsWith('```')) cleaned = cleaned.substring(0, cleaned.length - 3);
      try {
        return 'https://mermaid.ink/img/' + btoa(unescape(encodeURIComponent(cleaned.trim())));
      } catch(e) {
        return '';
      }
    };

    const supplyUrl = encodeMermaid(intelData.networkAnalysis?.supplyChainMermaid);
    const maUrl = encodeMermaid(intelData.networkAnalysis?.maMermaid);

    const content = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Intelligence Report</title></head>
      <body style="font-family: Arial, sans-serif; color: #333;">
        <h1 style="color: #0f172a;">Apex Intelligence Report</h1>
        <p><strong>Target:</strong> ${targets}</p>
        <p><strong>Category:</strong> ${category}</p>
        <p><strong>Framework:</strong> ${framework}</p>
        <p><strong>Audience:</strong> ${audience}</p>
        <br>
        <hr>
        <br>

        <h2 style="color: #0f172a;">1. Executive Summary</h2>
        <div style="line-height: 1.6;">${(intelData.executiveReport || '').replace(/\n/g, '<br>')}</div>
        <br>
        <hr>
        <br>

        <h2 style="color: #0f172a;">2. Market Models</h2>
        <img src="${qUrlMarket}" alt="Market Sizing Chart" style="max-width:600px; display: block; margin-bottom: 20px;" />
        <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; text-align: left;">
          <tr style="background-color: #f1f5f9;"><th>Category</th><th>Value</th><th>Description</th></tr>
          ${intelData.marketModels?.sizingChart?.map((item: any) => `<tr><td><strong>${item.name}</strong></td><td>${item.value}</td><td>${item.description}</td></tr>`).join('')}
        </table>
        <br>
        <hr>
        <br>

        <h2 style="color: #0f172a;">3. Company Performance</h2>
        ${getFinancialHtml()}
        <hr>
        <br>

        <h2 style="color: #0f172a;">4. Network Analytics</h2>
        
        <h3 style="color: #1e293b;">Supply Chain Vulnerability Mapper</h3>
        ${supplyUrl ? `<img src="${supplyUrl}" alt="Supply Chain Graph" style="max-width:600px; display: block; margin-bottom: 20px;" />` : '<p>No graph available</p>'}
        
        <h3 style="color: #1e293b;">M&A / Investment Graph</h3>
        ${maUrl ? `<img src="${maUrl}" alt="M&A Graph" style="max-width:600px; display: block; margin-bottom: 20px;" />` : '<p>No graph available</p>'}
        
        <h3 style="color: #1e293b;">Key Talent Signals</h3>
        <ul>
          ${intelData.networkAnalysis?.talentSignals?.map((signal: any) => `<li><strong style="color: #0284c7;">${signal.name} (${signal.movement}):</strong> ${signal.details}</li>`).join('') || ''}
        </ul>

      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', content], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Apex_Report_${targets.replace(/\s+/g, '_')}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNewResearch = () => {
    setIntelData(null);
    setTargets('');
    setCategory('');
    setFramework('');
    setAudience('');
    setActiveTab('dashboard');
    setIsSaved(false);
  };

  const handleSaveSettings = () => {
    const config = {
      reportLanguage,
      reportTone,
      dataComplexity
    };
    localStorage.setItem('apex_settings_config', JSON.stringify(config));
    setSaveSettingsSuccess(true);
    setTimeout(() => setSaveSettingsSuccess(false), 2000);
  };

  const handleSaveReport = () => {
    if (!intelData) return;
    const newReport = {
      id: Date.now(),
      date: new Date().toISOString(),
      targets,
      category,
      framework,
      audience,
      data: intelData
    };
    const updated = [newReport, ...savedReports];
    setSavedReports(updated);
    localStorage.setItem('apex_saved_reports', JSON.stringify(updated));
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const loadSavedReport = (report: any) => {
    setTargets(report.targets);
    setCategory(report.category);
    setFramework(report.framework);
    setAudience(report.audience);
    setIntelData(report.data);
    setActiveTab('dashboard');
    setIsSaved(true);
  };

  const deleteSavedReport = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedReports.filter(r => r.id !== id);
    setSavedReports(updated);
    localStorage.setItem('apex_saved_reports', JSON.stringify(updated));
  };

  const cleanMermaid = (chart: string) => {
    if (!chart) return '';
    let cleaned = chart.trim();
    if (cleaned.startsWith('```mermaid')) {
      cleaned = cleaned.substring(10);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.substring(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }
    return cleaned.trim();
  };

  return (
    <div className="min-h-screen bg-slate-100 flex font-sans text-slate-800">
      {/* Sidebar */}
      <aside className="w-[240px] bg-slate-900 text-white flex flex-col py-6 hidden md:flex">
        <div className="px-6 pb-8 pt-0 text-[18px] font-bold tracking-[-0.5px] flex items-center gap-2.5">
          <div className="w-6 h-6 bg-gradient-to-br from-teal-600 to-blue-600 rounded-md"></div>
          APEX INTELLIGENCE
        </div>
        
        <ul className="flex-1 list-none">
          <li 
            onClick={() => setActiveTab('dashboard')}
            className={`px-6 py-3 flex items-center gap-3 text-sm cursor-pointer transition-colors ${activeTab === 'dashboard' ? 'bg-slate-800 text-white border-l-4 border-teal-600' : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </li>
          <li 
            onClick={() => setActiveTab('market-models')}
            className={`px-6 py-3 flex items-center gap-3 text-sm cursor-pointer transition-colors ${activeTab === 'market-models' ? 'bg-slate-800 text-white border-l-4 border-teal-600' : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'}`}
          >
            <BarChart3 className="w-4 h-4" />
            Market Models
          </li>
          <li 
            onClick={() => setActiveTab('company-performance')}
            className={`px-6 py-3 flex items-center gap-3 text-sm cursor-pointer transition-colors ${activeTab === 'company-performance' ? 'bg-slate-800 text-white border-l-4 border-teal-600' : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'}`}
          >
            <Activity className="w-4 h-4" />
            Company Performance
          </li>
          <li 
            onClick={() => setActiveTab('network-analysis')}
            className={`px-6 py-3 flex items-center gap-3 text-sm cursor-pointer transition-colors ${activeTab === 'network-analysis' ? 'bg-slate-800 text-white border-l-4 border-teal-600' : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'}`}
          >
            <Globe className="w-4 h-4" />
            Network Analytics
          </li>
          <li 
            onClick={() => setActiveTab('saved-reports')}
            className={`px-6 py-3 flex items-center gap-3 text-sm cursor-pointer transition-colors ${activeTab === 'saved-reports' ? 'bg-slate-800 text-white border-l-4 border-teal-600' : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'}`}
          >
            <FileText className="w-4 h-4" />
            Saved Reports
          </li>
          <li 
            onClick={() => setActiveTab('settings')}
            className={`px-6 py-3 flex items-center gap-3 text-sm cursor-pointer transition-colors ${activeTab === 'settings' ? 'bg-slate-800 text-white border-l-4 border-teal-600' : 'text-slate-400 hover:bg-slate-800 hover:text-white border-l-4 border-transparent'}`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </li>
        </ul>
        
        {/* Auth Section Moved to Bottom of Sidebar */}
        <div className="p-4 border-t border-slate-800 mt-auto">
          {isAuthLoading ? (
            <div className="flex items-center justify-center p-2">
              <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
            </div>
          ) : user ? (
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-9 h-9 rounded-full border border-slate-700" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-9 h-9 bg-teal-500/20 text-teal-400 rounded-full flex items-center justify-center font-bold text-sm">
                  {user.displayName?.charAt(0) || 'U'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-slate-200 truncate">{user.displayName || 'User'}</span>
                <button onClick={handleLogout} className="text-xs text-slate-400 hover:text-slate-200 flex items-center mt-0.5 transition-colors">
                  <LogOut className="w-3 h-3 mr-1" /> Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-slate-800 text-slate-400 rounded-full flex items-center justify-center shrink-0">
                <UserCircle className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-slate-200 truncate">Guest User</span>
                <button onClick={handleLogin} className="text-xs text-teal-400 hover:text-teal-300 flex items-center mt-0.5 font-medium transition-colors">
                  <LogIn className="w-3 h-3 mr-1" /> Sign In / Sign Up
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 text-[11px] text-slate-600 border-t border-slate-800">
          v4.2.0-ENTERPRISE
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-[72px] bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center md:hidden">
              <div className="w-6 h-6 bg-gradient-to-br from-teal-600 to-blue-600 rounded-md mr-2"></div>
              <span className="font-bold text-slate-900">APEX</span>
            </div>
          </div>

          <div className="hidden md:flex gap-3">
            {intelData && (
              <button 
                onClick={handleSaveReport}
                disabled={isSaved}
                className={`px-4 py-2 rounded-md text-[13px] font-semibold cursor-pointer border transition-all flex items-center ${isSaved ? 'bg-teal-50 border-teal-200 text-teal-700' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'}`}
              >
                {isSaved ? 'Saved!' : 'Save Report'}
              </button>
            )}
            <button 
              onClick={handleExportWord}
              className="px-4 py-2 rounded-md text-[13px] font-semibold cursor-pointer border border-slate-200 bg-white hover:bg-slate-50 transition-all text-slate-800"
            >
              Export as Word
            </button>
            <button 
              onClick={handleNewResearch}
              className="px-4 py-2 rounded-md text-[13px] font-semibold cursor-pointer border border-blue-600 bg-blue-600 text-white hover:bg-blue-700 transition-all"
            >
              New Research
            </button>
          </div>
        </header>

        {/* Auth Error Display */}
        {authError && (
          <div className="bg-red-50 border-b border-red-200 text-red-700 p-3 text-sm flex items-center justify-between px-8 shrink-0">
            <div>
              <span className="font-bold mr-2">Authentication Error:</span>
              {authError}
            </div>
            <button onClick={() => setAuthError(null)} className="text-red-500 hover:text-red-700 font-bold">&times;</button>
          </div>
        )}

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-5xl mx-auto space-y-8">
            
            {/* Input Form Card */}
            {!intelData && activeTab === 'dashboard' && (
              <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                <h2 className="text-sm font-bold mb-4 text-slate-900 uppercase tracking-[1px]">Research Parameters</h2>
              
              <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Target(s)</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Apple, Microsoft, OpenAI" 
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition-all bg-slate-50 focus:bg-white text-[13px]"
                    value={targets}
                    onChange={e => setTargets(e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Category</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Business Strategy, Financials" 
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition-all bg-slate-50 focus:bg-white text-[13px]"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Framework</label>
                  <input 
                    type="text" 
                    placeholder="e.g. SWOT, Porter's 5 Forces" 
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition-all bg-slate-50 focus:bg-white text-[13px]"
                    value={framework}
                    onChange={e => setFramework(e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Audience</label>
                  <input 
                    type="text" 
                    placeholder="e.g. CEO, Venture Capitalist" 
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition-all bg-slate-50 focus:bg-white text-[13px]"
                    value={audience}
                    onChange={e => setAudience(e.target.value)}
                    required
                  />
                </div>
                
                <div className="md:col-span-2 pt-2">
                  <button 
                    type="submit" 
                    disabled={isGenerating}
                    className="w-full md:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md transition-all flex items-center justify-center text-[13px] disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Executing Autonomous Research...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 mr-2" />
                        Generate Intelligence Report
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
            )}

            {/* Empty States for other tabs */}
            {!intelData && activeTab === 'market-models' && (
              <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500">
                <BarChart3 className="w-16 h-16 mb-4 text-slate-300" />
                <h2 className="text-xl font-semibold text-slate-700">Market Models</h2>
                <p className="mt-2">Generate a report to view TAM/SAM/SOM and pricing elasticity.</p>
              </div>
            )}

            {!intelData && activeTab === 'company-performance' && (
              <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500">
                <Activity className="w-16 h-16 mb-4 text-slate-300" />
                <h2 className="text-xl font-semibold text-slate-700">Company Performance</h2>
                <p className="mt-2">Generate a report to view historical and projected financial performance charts.</p>
              </div>
            )}

            {!intelData && activeTab === 'network-analysis' && (
              <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500">
                <Globe className="w-16 h-16 mb-4 text-slate-300" />
                <h2 className="text-xl font-semibold text-slate-700">Network Analytics</h2>
                <p className="mt-2">Generate a report to view supply chain and M&A graphs.</p>
              </div>
            )}

            {activeTab === 'saved-reports' && (
              <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center"><FileText className="w-5 h-5 mr-2 text-teal-600"/> Saved Reports</h2>
                
                {savedReports.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                    <FileText className="w-16 h-16 mb-4 text-slate-300" />
                    <h3 className="text-lg font-semibold text-slate-700">No saved reports yet</h3>
                    <p className="mt-2 text-sm">Generate a report and click "Save Report" to keep it here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedReports.map((report) => (
                      <div 
                        key={report.id} 
                        onClick={() => loadSavedReport(report)}
                        className="p-5 border border-slate-200 rounded-lg hover:border-teal-500 hover:shadow-md transition-all cursor-pointer bg-slate-50 hover:bg-white group relative"
                      >
                        <button 
                          onClick={(e) => deleteSavedReport(report.id, e)}
                          className="absolute top-4 right-4 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete Report"
                        >
                          &times;
                        </button>
                        <div className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wider">
                          {new Date(report.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <h3 className="font-bold text-slate-800 text-lg mb-1 truncate">{report.targets}</h3>
                        <div className="text-sm text-slate-600 mb-3">{report.category} • {report.framework}</div>
                        <div className="inline-block px-2 py-1 bg-teal-100 text-teal-800 text-xs rounded font-medium">
                          Audience: {report.audience}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8 max-w-2xl mx-auto mt-8">
                <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center"><Settings className="w-5 h-5 mr-2 text-teal-600"/> Application Settings</h2>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Report Output Language</label>
                    <select 
                      value={reportLanguage} 
                      onChange={(e) => setReportLanguage(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none bg-slate-50 text-[14px]"
                    >
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                      <option value="Japanese">Japanese</option>
                      <option value="Chinese (Simplified)">Chinese (Simplified)</option>
                    </select>
                    <p className="text-xs text-slate-400">Determines the language of the AI-generated intelligence report.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Default Tone</label>
                    <select 
                      value={reportTone} 
                      onChange={(e) => setReportTone(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none bg-slate-50 text-[14px]"
                    >
                      <option value="Professional / Authoritative">Professional / Authoritative</option>
                      <option value="Academic / Highly Analytical">Academic / Highly Analytical</option>
                      <option value="Journalistic / Investigative">Journalistic / Investigative</option>
                      <option value="Accessible / High-Level">Accessible / High-Level</option>
                    </select>
                    <p className="text-xs text-slate-400">Controls the stylistic delivery and vocabulary of the executive summary.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-[0.5px]">Data Complexity</label>
                    <select 
                      value={dataComplexity} 
                      onChange={(e) => setDataComplexity(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none bg-slate-50 text-[14px]"
                    >
                      <option value="Standard Executive Summary">Standard Executive Summary</option>
                      <option value="Deep Granular Analysis">Deep Granular Analysis</option>
                      <option value="Brief / Bulleted Overview">Brief / Bulleted Overview</option>
                    </select>
                    <p className="text-xs text-slate-400">Adjusts how deep the AI analyzes the models and structural graphs.</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center gap-4">
                    <button 
                      onClick={handleSaveSettings}
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md transition-all text-sm"
                    >
                      Save Settings
                    </button>
                    {saveSettingsSuccess && (
                      <span className="text-teal-600 text-sm font-medium animate-pulse">Settings saved successfully!</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
                <p className="font-medium">Error generating report:</p>
                <p className="text-sm mt-1">{error}</p>
              </div>
            )}

            {/* Report Container */}
            {intelData && activeTab === 'dashboard' && (
              <div className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 flex flex-col overflow-hidden print:shadow-none print:border-none">
                {/* Report Header */}
                <div className="px-8 py-6 border-b border-slate-200 print:hidden">
                  <div className="flex gap-6 text-xs text-slate-500 uppercase tracking-[0.5px]">
                    <span>REF: #AI-{Math.floor(Math.random() * 10000)}</span>
                    <span>Generated: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    <span>Audience: {audience}</span>
                  </div>
                  <h1 className="text-2xl font-bold mt-2 text-slate-800">Intelligence Report</h1>
                </div>
                
                {/* Markdown Content */}
                <div className="p-8 prose prose-slate max-w-none prose-headings:text-slate-900 prose-a:text-teal-600 prose-blockquote:border-teal-500 prose-blockquote:bg-slate-50 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg text-[14px] leading-[1.6] text-slate-600">
                  <ReactMarkdown
                    components={{
                      code({node, inline, className, children, ...props}: any) {
                        const match = /language-(\w+)/.exec(className || '')
                        if (!inline && match && match[1] === 'mermaid') {
                          return <Mermaid chart={String(children).replace(/\n$/, '')} />
                        }
                        return <code className={className} {...props}>{children}</code>
                      }
                    }}
                  >
                    {intelData.executiveReport}
                  </ReactMarkdown>
                </div>
              </div>
            )}

            {intelData && activeTab === 'market-models' && (
              <div className="space-y-6">
                {/* Market Sizing Builder (Recharts) */}
                <div className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-slate-800 flex items-center"><Database className="w-5 h-5 mr-2 text-teal-600"/> Market Sizing</h2>
                    <button 
                      onClick={() => setShowSizingDesc(!showSizingDesc)}
                      className="text-xs flex items-center text-slate-500 hover:text-slate-800 transition-colors bg-slate-100 px-3 py-1.5 rounded-full"
                    >
                      <Info className="w-3 h-3 mr-1" /> {showSizingDesc ? 'Hide Details' : 'Show Details'}
                    </button>
                  </div>
                  
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={intelData.marketModels.sizingChart} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                        <XAxis type="number" tick={{fontSize: 12, fill: '#64748b'}} axisLine={false} tickLine={false} />
                        <YAxis dataKey="name" type="category" tick={{fontSize: 12, fill: '#475569', fontWeight: 600}} axisLine={false} tickLine={false} width={80} />
                        <RechartsTooltip 
                          cursor={{fill: '#f8fafc'}}
                          contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                        />
                        <Bar dataKey="value" fill="#0D9488" radius={[0, 4, 4, 0]} barSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {showSizingDesc && (
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                      {intelData.marketModels.sizingChart.map((item: any, i: number) => (
                        <div key={i} className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm">
                          <span className="font-bold text-slate-800 block mb-1">{item.name}</span>
                          <span className="text-slate-600">{item.description}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {intelData && activeTab === 'company-performance' && (
              <div className="space-y-6">
                {(Array.isArray(intelData.marketModels.financialReport) && intelData.marketModels.financialReport.length > 0) ? (
                  intelData.marketModels.financialReport[0].company ? (
                    // New Format (Multi-company separation)
                    intelData.marketModels.financialReport.map((companyData: any, idx: number) => (
                      <div key={idx} className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                        <h2 className="text-lg font-bold mb-6 text-slate-800 flex items-center">
                          <Activity className="w-5 h-5 mr-2 text-blue-600"/> 
                          Financial Performance — {companyData.company} (USD Billions)
                        </h2>
                        <div className="h-[350px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={companyData.data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                              <XAxis dataKey="period" tick={{fontSize: 12, fill: '#64748b'}} axisLine={false} tickLine={false} dy={10} />
                              <YAxis 
                                tick={{fontSize: 12, fill: '#64748b'}} 
                                axisLine={false} 
                                tickLine={false} 
                                dx={-10} 
                                tickFormatter={(val) => `$${val}B`}
                              />
                              <RechartsTooltip 
                                contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                formatter={(value: number, name: string) => [`$${value} Billion`, name]}
                              />
                              <Legend wrapperStyle={{paddingTop: '20px', fontSize: '12px'}} />
                              <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2563EB" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                              <Line type="monotone" dataKey="profit" name="Profit" stroke="#0D9488" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    ))
                  ) : (
                    // Old Format Fallback (For saved reports pre-update)
                    <div className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                      <h2 className="text-lg font-bold mb-6 text-slate-800 flex items-center">
                        <Activity className="w-5 h-5 mr-2 text-blue-600"/> 
                        Financial Performance — {targets} (USD Billions)
                      </h2>
                      <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={intelData.marketModels.financialReport} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis dataKey="period" tick={{fontSize: 12, fill: '#64748b'}} axisLine={false} tickLine={false} dy={10} />
                            <YAxis 
                              tick={{fontSize: 12, fill: '#64748b'}} 
                              axisLine={false} 
                              tickLine={false} 
                              dx={-10} 
                              tickFormatter={(val) => `$${val}B`}
                            />
                            <RechartsTooltip 
                              contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                              formatter={(value: number, name: string) => [`$${value} Billion`, name]}
                            />
                            <Legend wrapperStyle={{paddingTop: '20px', fontSize: '12px'}} />
                            <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2563EB" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                            <Line type="monotone" dataKey="profit" name="Profit" stroke="#0D9488" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="text-slate-500 italic p-8 text-center bg-white rounded-xl">No financial data available.</div>
                )}
              </div>
            )}

            {intelData && activeTab === 'network-analysis' && (
              <div className="space-y-6">
                {/* Supply Chain Vulnerability Mapper */}
                <div className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                  <h2 className="text-lg font-bold mb-6 text-slate-800 flex items-center"><GitMerge className="w-5 h-5 mr-2 text-red-500"/> Supply Chain Vulnerability Mapper</h2>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <Mermaid chart={cleanMermaid(intelData.networkAnalysis.supplyChainMermaid)} />
                  </div>
                </div>

                {/* M&A / Investment Graph */}
                <div className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                  <h2 className="text-lg font-bold mb-6 text-slate-800 flex items-center"><Globe className="w-5 h-5 mr-2 text-blue-600"/> M&A / Investment Graph</h2>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <Mermaid chart={cleanMermaid(intelData.networkAnalysis.maMermaid)} />
                  </div>
                </div>

                {/* Talent Migration Radar */}
                <div className="bg-white w-full rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-slate-200 p-8">
                  <h2 className="text-lg font-bold mb-6 text-slate-800 flex items-center"><Users className="w-5 h-5 mr-2 text-teal-600"/> Key Talent Signals</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {intelData.networkAnalysis.talentSignals.map((signal: any, i: number) => (
                      <div key={i} className="p-4 border border-slate-200 rounded-lg bg-white shadow-sm flex flex-col">
                        <div className="font-bold text-slate-900 text-lg">{signal.name}</div>
                        <div className="text-sm font-semibold text-blue-600 mb-2">{signal.movement}</div>
                        <div className="text-sm text-slate-600">{signal.details}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
          </div>
        </div>
      </main>
    </div>
  );
}

