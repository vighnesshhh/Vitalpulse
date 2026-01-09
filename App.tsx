import React, { useState } from 'react';
import { Activity, Brain, FileText, TrendingUp, AlertCircle, RefreshCw, ChevronRight, Upload, Info } from 'lucide-react';
import { RiskType, HeartRiskInput, StrokeRiskInput, PredictionResult } from './types';
import { predictRisk, analyzeMedicalReport } from './apiService';
import { MODEL_ACCURACY, MEDICAL_DISCLAIMER, NORMAL_RANGES } from './constants';
import RiskGauge from './components/RiskGauge';
import ComparisonChart from './components/ComparisonChart';

// --- Subcomponents ---

const InputField: React.FC<{ label: string; name: string; type: string; value: any; onChange: any }> = ({ label, name, type, value, onChange }) => (
  <div>
    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
    <input
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
    />
  </div>
);

const SelectField: React.FC<{ label: string; name: string; value: any; options: (string | { l: string, v: any })[]; onChange: any; isIndex?: boolean }> = ({ label, name, value, options, onChange, isIndex }) => (
  <div>
    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
    <select
      name={name}
      value={value}
      onChange={onChange}
      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
    >
      {options.map((opt) => {
        if (typeof opt === 'object') {
          return <option key={opt.l} value={opt.v}>{opt.l}</option>;
        }
        return <option key={opt} value={isIndex ? options.indexOf(opt) : opt}>{opt}</option>;
      })}
    </select>
  </div>
);

// --- Main Application ---

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<RiskType>('Heart');
  const [isPredicting, setIsPredicting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Defaults based on median population stats
  const [heartData, setHeartData] = useState<HeartRiskInput>({
    age: 45, sex: 'Male', cp: 0, trestbps: 120, chol: 200, fbs: false,
    restecg: 0, thalach: 150, exang: false, oldpeak: 0.0, slope: 1, ca: 0, thal: 2,
    diastolic_bp: 80, stress_level: 5, family_history: 0, diabetes: 0,
    obesity: 0, alcohol_consumption: 0, smoking: 0
  });

  const [strokeData, setStrokeData] = useState<StrokeRiskInput>({
    gender: 'Male', age: 60, hypertension: 0, heart_disease: 0,
    ever_married: 'Yes', work_type: 'Private', Residence_type: 'Urban',
    avg_glucose_level: 105, bmi: 28, smoking_status: 'never smoked'
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    setter: React.Dispatch<React.SetStateAction<any>>
  ) => {
    const { name, value, type } = e.target;
    setter((prev: any) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : (type === 'number' ? parseFloat(value) : value)
    }));
  };

  const onPredict = async () => {
    setIsPredicting(true);
    setError(null);
    try {
      const result = await predictRisk(activeTab, activeTab === 'Heart' ? heartData : strokeData);
      setPrediction(result);
    } catch (err: any) {
      console.error("Prediction failed:", err);
      // Friendly error handling
      const msg = err.message || "Prediction unavailable.";
      setError(msg.includes("Network") ? "Backend unreachable (check localhost:8000)" : msg);
    } finally {
      setIsPredicting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        // Base64 logic for strict type handling in future
        // const base64 = (reader.result as string).split(',')[1];
        // For now, we simulate extraction
        alert("Auto-extraction disabled in strict inference mode. Please enter values manually.");
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError("File parsing failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const chartData = [
    {
      name: 'Blood Pressure',
      userValue: activeTab === 'Heart' ? heartData.trestbps : 120,
      normalMin: NORMAL_RANGES.trestbps.min,
      normalMax: NORMAL_RANGES.trestbps.max,
      unit: NORMAL_RANGES.trestbps.unit
    },
    {
      name: 'Cholesterol',
      userValue: activeTab === 'Heart' ? heartData.chol : 180,
      normalMin: NORMAL_RANGES.chol.min,
      normalMax: NORMAL_RANGES.chol.max,
      unit: NORMAL_RANGES.chol.unit
    },
    {
      name: 'Glucose',
      userValue: activeTab === 'Stroke' ? strokeData.avg_glucose_level : 90,
      normalMin: NORMAL_RANGES.avgGlucoseLevel.min,
      normalMax: NORMAL_RANGES.avgGlucoseLevel.max,
      unit: NORMAL_RANGES.avgGlucoseLevel.unit
    },
    {
      name: 'BMI',
      userValue: activeTab === 'Stroke' ? strokeData.bmi : 22,
      normalMin: NORMAL_RANGES.bmi.min,
      normalMax: NORMAL_RANGES.bmi.max,
      unit: NORMAL_RANGES.bmi.unit
    }
  ];

  return (
    <div className="min-h-screen pb-12 bg-slate-50/50">
      {/* Navbar */}
      <nav className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Activity className="text-blue-600 h-8 w-8 mr-2" />
          <span className="text-2xl font-bold text-slate-900 tracking-tight">VITALPULSE</span>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Input Section */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              {/* Tab Switcher */}
              <div className="flex gap-2 mb-6 p-1 bg-slate-100 rounded-lg">
                <button
                  onClick={() => { setActiveTab('Heart'); setPrediction(null); }}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-semibold transition-all ${activeTab === 'Heart' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Heart Assessment
                </button>
                <button
                  onClick={() => { setActiveTab('Stroke'); setPrediction(null); }}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-semibold transition-all ${activeTab === 'Stroke' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Stroke Assessment
                </button>
              </div>

              {/* Form Content */}
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Parameters
                  </h3>
                  <label className="text-xs text-blue-600 font-medium cursor-pointer hover:underline flex items-center gap-1">
                    <Upload className="w-3 h-3" /> Upload Report
                    <input type="file" className="hidden" onChange={handleFileUpload} accept="image/*,application/pdf" />
                  </label>
                </div>

                {activeTab === 'Heart' ? (
                  <div className="grid grid-cols-1 gap-4">
                    <InputField label="Age" name="age" type="number" value={heartData.age} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    <SelectField label="Sex" name="sex" value={heartData.sex} options={['Male', 'Female']} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    <div className="grid grid-cols-2 gap-4">
                      <InputField label="Systolic BP" name="trestbps" type="number" value={heartData.trestbps} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                      <InputField label="Diastolic BP" name="diastolic_bp" type="number" value={heartData.diastolic_bp} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    </div>
                    <InputField label="Cholesterol" name="chol" type="number" value={heartData.chol} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    <InputField label="Max Heart Rate" name="thalach" type="number" value={heartData.thalach} onChange={(e: any) => handleInputChange(e, setHeartData)} />

                    <div className="grid grid-cols-2 gap-4">
                      <SelectField label="Family History" name="family_history" value={heartData.family_history} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                      <SelectField label="Diabetes" name="diabetes" value={heartData.diabetes} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    </div>
                    {/* Lifestyle */}
                    <div className="grid grid-cols-2 gap-4">
                      <SelectField label="Smoking" name="smoking" value={heartData.smoking} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                      <SelectField label="Obesity" name="obesity" value={heartData.obesity} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    </div>
                    <SelectField label="Alcohol Consumption" name="alcohol_consumption" value={heartData.alcohol_consumption} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setHeartData)} />
                    <InputField label="Stress (1-10)" name="stress_level" type="number" value={heartData.stress_level} onChange={(e: any) => handleInputChange(e, setHeartData)} />

                    <SelectField label="Chest Pain Type (Legacy)" name="cp" value={heartData.cp} options={['Typical Angina', 'Atypical Angina', 'Non-anginal', 'Asymptomatic']} onChange={(e: any) => handleInputChange(e, setHeartData)} isIndex />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    <InputField label="Age" name="age" type="number" value={strokeData.age} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <SelectField label="Gender" name="gender" value={strokeData.gender} options={[{ l: 'Male', v: 'Male' }, { l: 'Female', v: 'Female' }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <SelectField label="Hypertension" name="hypertension" value={strokeData.hypertension} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <SelectField label="Heart Disease" name="heart_disease" value={strokeData.heart_disease} options={[{ l: 'Yes', v: 1 }, { l: 'No', v: 0 }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />

                    <SelectField label="Marital Status" name="ever_married" value={strokeData.ever_married} options={[{ l: 'Married', v: 'Yes' }, { l: 'Single', v: 'No' }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <SelectField label="Work Type" name="work_type" value={strokeData.work_type} options={[{ l: 'Private', v: 'Private' }, { l: 'Self-employed', v: 'Self-employed' }, { l: 'Govt Job', v: 'Govt_job' }, { l: 'Children', v: 'children' }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <SelectField label="Residence" name="Residence_type" value={strokeData.Residence_type} options={[{ l: 'Urban', v: 'Urban' }, { l: 'Rural', v: 'Rural' }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />

                    <InputField label="Avg Glucose" name="avg_glucose_level" type="number" value={strokeData.avg_glucose_level} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <InputField label="BMI" name="bmi" type="number" value={strokeData.bmi} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                    <SelectField label="Smoking" name="smoking_status" value={strokeData.smoking_status} options={[{ l: 'Formerly', v: 'formerly smoked' }, { l: 'Never', v: 'never smoked' }, { l: 'Smokes', v: 'smokes' }]} onChange={(e: any) => handleInputChange(e, setStrokeData)} />
                  </div>
                )}

                <button
                  onClick={onPredict}
                  disabled={isPredicting}
                  className="w-full mt-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-200/50 transition-all flex items-center justify-center gap-2"
                >
                  {isPredicting ? <RefreshCw className="animate-spin" /> : <Brain className="w-5 h-5" />}
                  {isPredicting ? "Calculating..." : "Run Analysis"}
                </button>
              </div >
            </div >

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3 animate-in slide-in-from-top-2">
                <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={20} />
                <p className="text-sm text-red-800 font-medium">{error}</p>
              </div>
            )}
          </div >

          {/* Visualization Section */}
          <div className="lg:col-span-8 space-y-8">
            {!prediction && !isPredicting && (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center justify-center text-center space-y-4 min-h-[400px]">
                <div className="bg-slate-50 p-6 rounded-full">
                  <Activity className="text-slate-400 w-12 h-12" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Awaiting Clinical Data</h2>
                  <p className="text-slate-500 max-w-sm mx-auto mt-2">
                    Enter patient parameters to generate a real-time risk assessment using the inference engine.
                  </p>
                </div>
              </div>
            )}

            {isPredicting && (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center justify-center text-center space-y-6 min-h-[400px]">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-slate-100 border-t-blue-600 rounded-full animate-spin"></div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Inference Running...</h3>
                  <p className="text-slate-500 mt-2">Connecting to local inference engine.</p>
                </div>
              </div>
            )}

            {prediction && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Result Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-bold uppercase rounded-full">
                        Analysis Complete
                      </span>
                      <span className="text-xs text-slate-400">Acc: {MODEL_ACCURACY[activeTab]}%</span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800 mb-2">{prediction.label}</h2>
                    <p className="text-slate-600 text-sm leading-relaxed mb-6">
                      {prediction.explanation}
                    </p>

                    <div className="space-y-3">
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                        <Info size={16} /> Clinical Notes:
                      </h4>
                      <ul className="space-y-2">
                        {prediction.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                            <ChevronRight className="text-blue-500 shrink-0 mt-0.5" size={16} />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col items-center justify-center">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Risk Probability</h3>
                    <RiskGauge score={prediction.riskScore} label={prediction.label} />
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
                  <div className="mb-6">
                    <h3 className="text-xl font-bold text-slate-800">Vitals vs. Population Norms</h3>
                  </div>
                  <ComparisonChart data={chartData} />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
