import React, { useState } from 'react';
import {
  Bot,
  Stethoscope,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Building2,
  Sparkles,
  RefreshCw,
  Info
} from 'lucide-react';

export default function AIAssistant() {
  const [symptomInput, setSymptomInput] = useState('');
  const [patientAge, setPatientAge] = useState(42);
  const [patientGender, setPatientGender] = useState('Male');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  const sampleCases = [
    { title: 'Acute Chest Tightness & Dyspnea', age: 58, gender: 'Male', symptoms: 'Severe retrosternal pressure radiating to left arm, shortness of breath, diaphoresis for 45 minutes.' },
    { title: 'Chronic Migraine & Photophobia', age: 31, gender: 'Female', symptoms: 'Throbbing right-sided headache, nausea, sensitivity to bright lights, onset 4 hours ago.' },
    { title: 'Pediatric High Fever & Cough', age: 6, gender: 'Male', symptoms: 'Persistent dry cough, fever of 38.9°C, decreased appetite and mild lethargy.' }
  ];

  const handleRunAnalysis = (e) => {
    if (e) e.preventDefault();
    if (!symptomInput.trim()) return;

    setAnalyzing(true);
    setAnalysisResult(null);

    // Rule-based Clinical Decision Support Engine Simulation
    setTimeout(() => {
      const text = symptomInput.toLowerCase();
      let urgency = 'Routine';
      let dept = 'General Medicine';
      let confidence = 92;
      let differential = [];
      let recommendations = [];
      let emergencyWarning = false;

      if (text.includes('chest') || text.includes('arm') || text.includes('cardiac') || text.includes('palpitations') || text.includes('shortness of breath')) {
        urgency = 'Emergency';
        dept = 'Cardiology';
        confidence = 96;
        emergencyWarning = true;
        differential = ['Acute Coronary Syndrome (ACS)', 'Angina Pectoris', 'Pericarditis'];
        recommendations = [
          'Immediate 12-lead ECG assessment',
          'Troponin I / T cardiac enzyme biomarker panel',
          'Continuous pulse oximetry and telemetry monitoring',
          'Emergency physician evaluation'
        ];
      } else if (text.includes('headache') || text.includes('migraine') || text.includes('numbness') || text.includes('vertigo') || text.includes('seizure')) {
        urgency = 'Urgent';
        dept = 'Neurology';
        confidence = 88;
        differential = ['Migraine with Aura', 'Tension-type Headache', 'Transient Ischemic Attack (Rule out)'];
        recommendations = [
          'Non-contrast Brain CT / MRI scan if focal neurological deficits present',
          'Neurological examination of cranial nerves',
          'Dark-room rest and oral hydration protocol'
        ];
      } else if (text.includes('fever') || text.includes('child') || text.includes('cough') || text.includes('pediatric')) {
        urgency = 'Urgent';
        dept = 'Pediatrics';
        confidence = 90;
        differential = ['Upper Respiratory Tract Infection (URTI)', 'Pediatric Viral Fever', 'Bronchitis'];
        recommendations = [
          'Antipyretic therapy as per pediatric weight dosing chart',
          'Hydration monitoring and lung auscultation',
          'Pediatric specialist evaluation'
        ];
      } else {
        urgency = 'Routine';
        dept = 'General Medicine';
        confidence = 85;
        differential = ['General Outpatient Evaluation Needed', 'Stress-related Symptoms'];
        recommendations = [
          'Standard physical examination by general practitioner',
          'Routine blood panel (CBC, Metabolic Panel)',
          'Follow-up appointment booking'
        ];
      }

      setAnalysisResult({
        urgency,
        dept,
        confidence,
        emergencyWarning,
        differential,
        recommendations,
        timestamp: new Date().toLocaleTimeString()
      });

      setAnalyzing(false);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-900 via-slate-900 to-cyan-950 p-6 rounded-2xl text-white shadow-xl">
        <div>
          <div className="flex items-center space-x-2">
            <Bot className="w-6 h-6 text-teal-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Clinical Support AI Prototype</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">AI Healthcare Triage Assistant</h1>
          <p className="text-xs text-slate-300 mt-0.5">Automated symptom decision support and specialty routing</p>
        </div>

        <div className="bg-amber-500/20 border border-amber-400/40 p-3 rounded-xl max-w-sm text-[11px] text-amber-200">
          <div className="font-bold flex items-center gap-1 text-amber-300">
            <Info className="w-3.5 h-3.5" /> Educational Prototype Disclaimer
          </div>
          This AI module is a decision-support prototype and does NOT replace professional physician diagnosis.
        </div>
      </div>

      {/* Main Grid: Input Column & Result Column */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Symptom Input Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-teal-600" />
              Patient Clinical Input
            </h2>
            <span className="text-xs font-mono text-slate-400">Step 1 of 2</span>
          </div>

          <form onSubmit={handleRunAnalysis} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Patient Age</label>
                <input
                  type="number"
                  value={patientAge}
                  onChange={(e) => setPatientAge(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={patientGender}
                  onChange={(e) => setPatientGender(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Presenting Symptoms & Duration *</label>
              <textarea
                rows={4}
                required
                value={symptomInput}
                onChange={(e) => setSymptomInput(e.target.value)}
                placeholder="Describe patient complaints, onset, pain scale, and affected anatomical regions..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-teal-500 focus:outline-hidden leading-relaxed"
              />
            </div>

            {/* Quick Sample Presets */}
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block mb-2">Load Sample Clinical Case:</span>
              <div className="flex flex-wrap gap-2">
                {sampleCases.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setPatientAge(c.age);
                      setPatientGender(c.gender);
                      setSymptomInput(c.symptoms);
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-600 rounded-lg text-[11px] font-medium transition-colors border border-slate-200"
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={analyzing || !symptomInput.trim()}
              className="w-full py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-teal-900/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Processing Clinical Rules Engine...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-teal-200" />
                  <span>Analyze Symptoms & Suggest Triage</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: AI Triage Recommendation Output */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Bot className="w-5 h-5 text-teal-600" />
                AI Triage Recommendation
              </h2>
              {analysisResult && (
                <span className="text-[10px] font-mono text-slate-400">Generated at {analysisResult.timestamp}</span>
              )}
            </div>

            {!analysisResult && !analyzing && (
              <div className="py-16 text-center text-slate-400 text-xs space-y-2">
                <Bot className="w-12 h-12 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-600">Awaiting Clinical Input</p>
                <p className="text-slate-400">Fill in patient symptoms on the left to generate triage guidance.</p>
              </div>
            )}

            {analyzing && (
              <div className="py-20 text-center text-slate-500 text-xs space-y-3">
                <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="font-semibold text-slate-700">Evaluating Differential Diagnosis Matrix...</p>
              </div>
            )}

            {analysisResult && (
              <div className="space-y-4 text-xs">
                {/* Emergency Warning */}
                {analysisResult.emergencyWarning && (
                  <div className="p-4 bg-rose-500/10 border-2 border-rose-500 rounded-xl space-y-1 text-rose-800">
                    <div className="font-bold text-sm flex items-center gap-2 text-rose-700">
                      <ShieldAlert className="w-5 h-5 text-rose-600 animate-pulse" />
                      CRITICAL TRIAGE LEVEL: EMERGENCY
                    </div>
                    <p className="text-xs text-rose-900">
                      Symptoms indicate potential high-risk cardiac or circulatory event. Immediate emergency physician protocol required!
                    </p>
                  </div>
                )}

                {/* Score Grid */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Triage Severity</span>
                    <span className={`text-base font-bold ${
                      analysisResult.urgency === 'Emergency' ? 'text-rose-600' :
                      analysisResult.urgency === 'Urgent' ? 'text-amber-600' :
                      'text-emerald-600'
                    }`}>
                      {analysisResult.urgency}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Suggested Specialty</span>
                    <span className="text-base font-bold text-teal-700 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      {analysisResult.dept}
                    </span>
                  </div>
                </div>

                {/* Differential Diagnosis List */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800">Differential Diagnosis Considerations:</h4>
                  <div className="space-y-1">
                    {analysisResult.differential.map((d, i) => (
                      <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-slate-700 font-medium">
                        <span>{d}</span>
                        <span className="text-[10px] text-teal-600 font-mono font-semibold">Priority #{i + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommended Next Actions */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-800">Recommended Clinical Actions:</h4>
                  <ul className="space-y-1.5">
                    {analysisResult.recommendations.map((r, i) => (
                      <li key={i} className="flex items-start space-x-2 text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Footer Disclaimer Box */}
          <div className="mt-6 pt-4 border-t border-slate-100 text-[10px] text-slate-400 bg-slate-50 p-3 rounded-xl">
            <strong>Notice:</strong> This AI prototype uses deterministic triage algorithms based on SCMS capstone design specs. Final diagnosis remains the sole responsibility of licensed medical personnel.
          </div>
        </div>
      </div>
    </div>
  );
}
