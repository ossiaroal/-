
import { GoogleGenAI, Type } from "@google/genai";
import { WeatherData, NavigationResult, VehicleProfile, TripLog, ChargingLog } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const fetchWeatherAndPressure = async (lat: number, lng: number): Promise<WeatherData> => {
  if (!apiKey) {
    throw new Error("API Key missing");
  }

  // Updated prompt for Chinese response and Speed Limit extraction
  const prompt = `
    我现在在纬度 ${lat}, 经度 ${lng}。
    请使用 Google 搜索查找此特定位置的实时天气、路况和当前道路限速。
    
    我需要以下信息（请用中文回答）：
    1. 当前气温 (摄氏度)
    2. 天气状况 (例如：晴朗、多云、雨、雪、雾)
    3. 气压 (hPa) - 用于高度计校准
    4. 地点名称 (城市/区域)
    5. 湿度
    6. 风速/风向
    7. 交通状况 (畅通、繁忙、拥堵)
    8. 当前道路限速 (数字，例如 60, 80, 120。如果找不到具体限速，请根据道路类型估算一个合理值，例如高速120，市区50)

    请严格按照以下纯文本格式返回：
    Location: [地点名称]
    Temp: [数值]°C
    Condition: [天气状况]
    Pressure: [数值] hPa
    Humidity: [数值]%
    Wind: [数值]
    Traffic: [畅通/繁忙/拥堵]
    SpeedLimit: [数值]
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "";
    
    const extract = (key: string, defaultVal: string) => {
      const regex = new RegExp(`${key}:\\s*(.+)`, 'i');
      const match = text.match(regex);
      return match ? match[1].trim() : defaultVal;
    };

    const speedLimitStr = extract("SpeedLimit", "0");
    const speedLimit = parseInt(speedLimitStr.replace(/[^0-9]/g, '')) || 0;

    return {
      locationName: extract("Location", "未知地点"),
      temperature: extract("Temp", "--"),
      condition: extract("Condition", "未知"),
      pressure: extract("Pressure", "1013"),
      humidity: extract("Humidity", "--"),
      wind: extract("Wind", "--"),
      traffic: extract("Traffic", "畅通"),
      speedLimit: speedLimit > 0 ? speedLimit : undefined,
      timestamp: Date.now()
    };

  } catch (error) {
    console.error("Gemini Weather Error:", error);
    throw error;
  }
};

export interface BillAnalysisResult {
  cost: number;
  energy: number;
  stationName: string;
  year?: number;
  month?: number;
  day?: number;
}

export const analyzeChargingBill = async (base64Image: string): Promise<BillAnalysisResult> => {
  if (!apiKey) throw new Error("API Key missing");

  const base64Data = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Data
            }
          },
          {
            text: "分析这张电动车充电小票或屏幕截图。提取总金额(元)、总电量(kWh)、充电站名称和日期。返回 JSON 格式。"
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cost: { type: Type.NUMBER },
            energy: { type: Type.NUMBER },
            stationName: { type: Type.STRING },
            year: { type: Type.NUMBER },
            month: { type: Type.NUMBER },
            day: { type: Type.NUMBER }
          },
          required: ["cost", "energy", "stationName"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text) as BillAnalysisResult;

  } catch (error) {
    console.error("Gemini Bill Vision Error:", error);
    return { cost: 0, energy: 0, stationName: "未知站点" };
  }
};

export const diagnoseVehicleIssue = async (base64Image: string | null, description: string, vehicleModel: string): Promise<{analysis: string, severity: 'low'|'medium'|'high'}> => {
    if (!apiKey) throw new Error("API Key missing");
    
    const parts: any[] = [{ text: `车型: ${vehicleModel}. 问题描述: ${description}. 请分析潜在问题。如果有图片，请识别仪表盘警告灯。请用中文提供安全建议（可以继续驾驶吗？还是需要立即停车？）。返回 JSON，包含 'analysis' (字符串) 和 'severity' (low, medium, high)。` }];

    if (base64Image) {
        const base64Data = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        parts.unshift({
            inlineData: {
                mimeType: "image/jpeg",
                data: base64Data
            }
        });
    }

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        analysis: { type: Type.STRING },
                        severity: { type: Type.STRING, enum: ["low", "medium", "high"] }
                    },
                    required: ["analysis", "severity"]
                }
            }
        });
        return JSON.parse(response.text || "{}");
    } catch (e) {
        return { analysis: "无法诊断，请前往服务中心检查。", severity: "medium" };
    }
};

export const getTirePressureAdvice = (tempStr: string): string => {
    const temp = parseInt(tempStr) || 20;
    if (temp < 7) return `低温 (${temp}°C): 空气收缩。建议比标准胎压高 0.2 bar。`;
    if (temp > 30) return `高温 (${temp}°C): 空气膨胀。请注意监测胎压，避免过充。`;
    return `当前气温 (${temp}°C): 建议维持原厂标准胎压 (约 2.5 bar)。`;
};

export const getExtremeWeatherAlert = (condition: string): string | null => {
    const lower = condition.toLowerCase();
    if (lower.includes('snow') || lower.includes('ice') || lower.includes('freez') || lower.includes('雪') || lower.includes('冰')) {
        return "冰雪预警: 请减速慢行，保持车距，警惕黑冰。";
    }
    if ((lower.includes('rain') || lower.includes('雨')) && (lower.includes('heavy') || lower.includes('storm') || lower.includes('暴'))) {
        return "暴雨预警: 有水滑风险，请避免使用巡航模式。";
    }
    if (lower.includes('fog') || lower.includes('雾')) {
        return "大雾预警: 请开启雾灯，禁用远光灯。";
    }
    return null;
};

export const resolveNavigationRequest = async (audioBase64: string, currentLat: number, currentLng: number, mimeType: string = "audio/webm"): Promise<NavigationResult> => {
  if (!apiKey) throw new Error("API Key missing");

  // Remove header if present
  const base64Data = audioBase64.split(',')[1] || audioBase64;

  const prompt = `
    用户正在驾驶并发出语音导航指令。
    当前位置: ${currentLat}, ${currentLng}.
    1. 转录语音内容。
    2. 识别目的地。
    3. 使用 Google 搜索查找目的地的坐标和地址。
    4. 返回 JSON 对象: destinationName, address, latitude, longitude。
    
    如果用户询问类别（例如“最近的加油站”），请查找附近最好的选项。
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Data } },
          { text: prompt }
        ]
      },
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            destinationName: { type: Type.STRING },
            address: { type: Type.STRING },
            latitude: { type: Type.NUMBER },
            longitude: { type: Type.NUMBER }
          },
          required: ["destinationName", "address", "latitude", "longitude"]
        }
      }
    });

    const text = response.text || "";
    return JSON.parse(text) as NavigationResult;

  } catch (error) {
    console.error("Gemini Navigation Error:", error);
    throw error;
  }
};

export const identifyVehicle = async (base64Image: string): Promise<Partial<VehicleProfile>> => {
    if (!apiKey) throw new Error("API Key missing");
    const base64Data = base64Image.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    { inlineData: { mimeType: "image/jpeg", data: base64Data } },
                    { text: "Identify car make/model/range(km). Return JSON." }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        make: { type: Type.STRING },
                        model: { type: Type.STRING },
                        maxRangeKm: { type: Type.NUMBER }
                    },
                    required: ["make", "model", "maxRangeKm"]
                }
            }
        });
        return JSON.parse(response.text || "{}");
    } catch (e) {
        return { make: "未知", model: "车辆", maxRangeKm: 500 };
    }
};
