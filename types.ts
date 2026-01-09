
export type RiskType = 'Heart' | 'Stroke';

export interface HeartRiskInput {
  age: number;
  sex: 'Male' | 'Female';
  cp: number; // Chest Pain Type (0-3)
  trestbps: number; // Resting Blood Pressure
  chol: number; // Cholesterol
  fbs: boolean; // Fasting Blood Sugar > 120
  restecg: number; // Resting ECG
  thalach: number; // Max Heart Rate
  exang: boolean; // Exercise Induced Angina
  oldpeak: number; // ST Depression
  slope: number;
  ca: number; // Number of major vessels
  thal: number;
  // New Fields for Large Model
  diastolic_bp: number;
  stress_level: number;
  family_history: number;
  diabetes: number;
  obesity: number;
  alcohol_consumption: number;
  smoking: number;
}

export interface StrokeRiskInput {
  gender: 'Male' | 'Female' | 'Other';
  age: number;
  hypertension: number; // 0 or 1
  heart_disease: number; // 0 or 1
  ever_married: 'Yes' | 'No';
  work_type: 'Private' | 'Self-employed' | 'Govt_job' | 'children' | 'Never_worked';
  Residence_type: 'Urban' | 'Rural';
  avg_glucose_level: number;
  bmi: number;
  smoking_status: 'formerly smoked' | 'never smoked' | 'smokes' | 'Unknown';
}

export interface PredictionResult {
  riskScore: number; // 0 to 1
  label: string;
  explanation: string;
  recommendations: string[];
  parameters: {
    name: string;
    value: number | string;
    normalRange: string;
    status: 'normal' | 'high' | 'low';
  }[];
}

export interface MedicalReport {
  fileName: string;
  analysis: string;
  extractedValues: Partial<HeartRiskInput & StrokeRiskInput>;
}
