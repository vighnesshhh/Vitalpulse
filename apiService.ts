import { HeartRiskInput, StrokeRiskInput, PredictionResult, RiskType } from "./types";

const API_BASE_URL = "http://127.0.0.1:8000";

// Standard chest pain type mapping specific to the model's training encoding
// 0: TA, 1: ATA, 2: NAP, 3: Asymptomatic
const CHEST_PAIN_MAP: Record<number, string> = {
    0: "Typical Angina",
    1: "Atypical Angina",
    2: "Non-anginal Pain",
    3: "Asymptomatic"
};

export const analyzeMedicalReport = async (base64Data: string, mimeType: string): Promise<any> => {
    // Placeholder for OCR/LLM integration. 
    // In strict offline mode, this is disabled to prevent external API dependency leaks.
    console.debug("Medical report analysis requested (Offline Mode)");
    return {
        summary: "Report analysis disabled in offline inference mode.",
        age: 0, trestbps: 0, chol: 0, avgGlucoseLevel: 0, bmi: 0, thalach: 0
    };
};

export const predictRisk = async (
    type: RiskType,
    data: HeartRiskInput | StrokeRiskInput
): Promise<PredictionResult> => {

    // 1. Endpoint Resolution
    const endpoint = type === 'Heart' ? 'predict-heart' : 'predict-stroke';

    // 2. Payload Construction (Adapter Layer)
    let payload = {};

    if (type === 'Heart') {
        const d = data as HeartRiskInput;
        payload = {
            age: d.age,
            sex: d.sex.toLowerCase(),
            resting_bp: d.trestbps,
            cholesterol: d.chol,
            max_heart_rate: d.thalach,
            chest_pain_type: CHEST_PAIN_MAP[d.cp] || "Typical Angina",
            diastolic_bp: d.diastolic_bp,
            stress_level: d.stress_level,
            family_history: Number(d.family_history),
            diabetes: Number(d.diabetes),
            obesity: Number(d.obesity),
            alcohol_consumption: Number(d.alcohol_consumption),
            smoking: Number(d.smoking)
        };
    } else {
        const d = data as StrokeRiskInput;
        payload = {
            gender: d.gender,
            age: d.age,
            hypertension: Number(d.hypertension) === 1 ? 1 : 0,
            heart_disease: Number(d.heart_disease) === 1 ? 1 : 0,
            ever_married: d.ever_married,
            work_type: d.work_type,
            Residence_type: d.Residence_type,
            avg_glucose: d.avg_glucose_level,
            bmi: d.bmi,
            smoking_status: d.smoking_status
        };
    }

    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            await handleApiError(response);
        }

        const result = await response.json();
        return processPredictionResult(type, data, result);

    } catch (error) {
        console.error(`[${type} Prediction Error]`, error);
        throw error;
    }
};

// --- Helpers ---

const handleApiError = async (response: Response) => {
    const errorText = await response.text();
    let msg = `API Error: ${response.status}`;

    try {
        // Validation errors usually come as detailed JSON
        const json = JSON.parse(errorText);
        if (json.detail) {
            msg = Array.isArray(json.detail)
                ? `Input Error: ${json.detail[0]?.msg || 'Invalid Data'}`
                : json.detail;
        }
    } catch {
        // Keep generic message if JSON parse fails
    }
    throw new Error(msg);
};

const processPredictionResult = (
    type: RiskType,
    input: HeartRiskInput | StrokeRiskInput,
    apiResult: any
): PredictionResult => {

    const recommendations: string[] = [];
    const parameters: any[] = [];

    // Generate actionable feedback based on standard clinical ranges
    if (type === 'Heart') {
        const h = input as HeartRiskInput;

        // Cholesterol
        if (h.chol > 200) recommendations.push("Lipid profile elevated. Consult a cardiologist for dietary management.");
        parameters.push({ name: "Cholesterol", value: h.chol, normalRange: "< 200 mg/dL", status: h.chol > 200 ? 'high' : 'normal' });

        // Blood Pressure (Systolic)
        if (h.trestbps >= 140) recommendations.push("Hypertension Stage 2 detected. Immediate medical attention advised.");
        else if (h.trestbps > 120) recommendations.push("Systolic BP elevated. Monitor regularly and reduce sodium.");
        parameters.push({ name: "Systolic BP", value: h.trestbps, normalRange: "< 120 mmHg", status: h.trestbps > 120 ? 'high' : 'normal' });

        // Heart Rate
        let hrStatus = 'normal';
        if (h.thalach > 170) { hrStatus = 'high'; recommendations.push("Abnormally high heart rate detected."); }
        else if (h.thalach < 60) { hrStatus = 'low'; recommendations.push("Bradycardia (low heart rate) detected."); }
        parameters.push({ name: "Max HR", value: h.thalach, normalRange: "60-170 bpm", status: hrStatus });

    } else {
        const s = input as StrokeRiskInput;

        // Glucose
        if (s.avg_glucose_level > 200) recommendations.push("High blood glucose suggests potential diabetes. Urgent check required.");
        else if (s.avg_glucose_level > 140) recommendations.push("Elevated glucose (Pre-diabetes range). Diet control needed.");
        parameters.push({ name: "Avg Glucose", value: s.avg_glucose_level, normalRange: "70-140 mg/dL", status: s.avg_glucose_level > 140 ? 'high' : 'normal' });

        // BMI
        if (s.bmi >= 30) recommendations.push("Obesity is a major risk factor for stroke. Weight management plan recommended.");
        else if (s.bmi >= 25) recommendations.push("Overweight category. Regular exercise advised.");
        parameters.push({ name: "BMI", value: s.bmi, normalRange: "18.5-24.9", status: s.bmi >= 25 ? 'high' : 'normal' });
    }

    // Fallback Recommendations based on Overall Risk Level
    if (recommendations.length === 0) {
        if (apiResult.risk_level.includes("High")) {
            recommendations.push("Critical Risk Warning: While individual vitals may seem normal, your combined risk profile (Age/History/Lifestyle) indicates high danger. Consult a specialist immediately.");
        } else if (apiResult.risk_level.includes("Moderate")) {
            recommendations.push("Moderate Risk: Proactive lifestyle changes (Diet/Exercise) can significantly lower your long-term risk.");
        } else {
            recommendations.push("Vitals are optimal. Continue maintaining a healthy lifestyle to keep risk low.");
        }
    }

    return {
        riskScore: apiResult.risk_percentage / 100,
        label: apiResult.risk_level,
        explanation: `Clinical analysis complete. Calculated risk: ${apiResult.risk_percentage}% (${apiResult.risk_level}).`,
        recommendations: recommendations,
        parameters: parameters
    };
};
