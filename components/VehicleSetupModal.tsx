
import React, { useState, useRef, useEffect } from 'react';
import { identifyVehicle } from '../services/geminiService';
import { VehicleProfile } from '../types';

interface VehicleSetupModalProps {
    isOpen: boolean;
    onSave: (profile: VehicleProfile) => void;
    onClose: () => void;
    initialProfile?: VehicleProfile | null;
}

export const VehicleSetupModal: React.FC<VehicleSetupModalProps> = ({ isOpen, onSave, onClose, initialProfile }) => {
    const [image, setImage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [step, setStep] = useState<'photo' | 'edit'>('photo');
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Use strings for numeric inputs to handle empty states/deletion correctly
    const [formData, setFormData] = useState({
        make: '',
        model: '',
        maxRangeKm: '500', 
        currentBatteryPercent: '80'
    });

    // Initialize state when opening
    useEffect(() => {
        if (isOpen) {
            setError(null);
            if (initialProfile) {
                // Edit mode: pre-fill data
                setStep('edit');
                setFormData({
                    make: initialProfile.make,
                    model: initialProfile.model,
                    maxRangeKm: String(initialProfile.maxRangeKm),
                    currentBatteryPercent: String(initialProfile.currentBatteryPercent)
                });
                setImage(initialProfile.photoUrl || null);
            } else {
                // New profile mode: reset
                setStep('photo');
                setFormData({
                    make: '',
                    model: '',
                    maxRangeKm: '500',
                    currentBatteryPercent: '80'
                });
                setImage(null);
            }
        }
    }, [isOpen, initialProfile]);

    if (!isOpen) return null;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = async () => {
            const base64 = reader.result as string;
            setImage(base64);
            setIsProcessing(true);
            setError(null);
            try {
                const result = await identifyVehicle(base64);
                setFormData(prev => ({
                    ...prev,
                    make: result.make || prev.make || '',
                    model: result.model || prev.model || '',
                    maxRangeKm: result.maxRangeKm ? String(result.maxRangeKm) : prev.maxRangeKm
                }));
                setStep('edit');
            } catch (err) {
                setError("识别失败，请手动输入");
                setStep('edit');
            } finally {
                setIsProcessing(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleSave = () => {
        if (!formData.make.trim() || !formData.model.trim()) {
            setError("请输入品牌和型号");
            return;
        }
        
        // Safe parsing
        const maxRange = parseFloat(formData.maxRangeKm);
        const currentBattery = parseFloat(formData.currentBatteryPercent);

        if (isNaN(maxRange) || isNaN(currentBattery)) {
            setError("请输入有效的数字");
            return;
        }

        const profile: VehicleProfile = {
            make: formData.make,
            model: formData.model,
            maxRangeKm: maxRange,
            currentBatteryPercent: currentBattery,
            lastSyncTime: Date.now(),
            photoUrl: image || undefined
        };
        onSave(profile);
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in">
            <div className="bg-[#1C1C1E] w-full max-w-md rounded-[32px] p-6 border border-white/10 shadow-2xl relative overflow-y-auto max-h-[90vh]">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>

                <h2 className="text-2xl font-bold text-white mb-2">{initialProfile ? '修改车辆档案' : '绑定您的爱车'}</h2>
                <p className="text-gray-500 text-sm mb-6">我们将根据您的车型提供专属的续航估算和充电建议。</p>

                {error && (
                    <div className="mb-4 bg-red-500/20 border border-red-500/50 rounded-xl p-3 text-red-200 text-sm flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        {error}
                    </div>
                )}

                {step === 'photo' && (
                    <div className="space-y-4">
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-white/20 rounded-2xl h-48 flex flex-col items-center justify-center text-gray-500 hover:bg-white/5 transition-colors cursor-pointer"
                        >
                            {isProcessing ? (
                                <div className="flex flex-col items-center">
                                    <div className="animate-spin h-8 w-8 border-2 border-green-500 border-t-transparent rounded-full mb-2"></div>
                                    <span>AI 正在识别车型...</span>
                                </div>
                            ) : (
                                <>
                                    <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                    <span>拍摄或上传车辆照片</span>
                                </>
                            )}
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                        </div>
                        <button 
                            onClick={() => setStep('edit')}
                            className="w-full py-3 text-gray-400 hover:text-white transition-colors"
                        >
                            跳过，手动输入 &rarr;
                        </button>
                    </div>
                )}

                {step === 'edit' && (
                    <div className="space-y-4">
                         {image && (
                             <div className="relative">
                                <img src={image} alt="Car" className="w-full h-32 object-cover rounded-xl mb-4" />
                                <button 
                                    onClick={() => { setStep('photo'); setImage(null); }}
                                    className="absolute bottom-2 right-2 text-xs bg-black/60 text-white px-2 py-1 rounded-lg"
                                >
                                    重新拍照
                                </button>
                             </div>
                         )}
                         
                         <div>
                             <label className="text-xs text-gray-400 uppercase font-bold">品牌</label>
                             <input value={formData.make} onChange={e => setFormData({...formData, make: e.target.value})} className="w-full bg-[#2C2C2E] rounded-xl p-3 text-white mt-1 outline-none focus:ring-1 focus:ring-green-500" placeholder="例如：Tesla" />
                         </div>
                         <div>
                             <label className="text-xs text-gray-400 uppercase font-bold">型号</label>
                             <input value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} className="w-full bg-[#2C2C2E] rounded-xl p-3 text-white mt-1 outline-none focus:ring-1 focus:ring-green-500" placeholder="例如：Model 3" />
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-gray-400 uppercase font-bold">满电续航 (km)</label>
                                <input 
                                    type="number" 
                                    value={formData.maxRangeKm} 
                                    onChange={e => setFormData({...formData, maxRangeKm: e.target.value})} 
                                    className="w-full bg-[#2C2C2E] rounded-xl p-3 text-white mt-1 outline-none focus:ring-1 focus:ring-green-500" 
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-400 uppercase font-bold">当前电量 (%)</label>
                                <input 
                                    type="number" 
                                    value={formData.currentBatteryPercent} 
                                    onChange={e => setFormData({...formData, currentBatteryPercent: e.target.value})} 
                                    className="w-full bg-[#2C2C2E] rounded-xl p-3 text-white mt-1 outline-none focus:ring-1 focus:ring-green-500" 
                                />
                            </div>
                         </div>
                         
                         <button 
                            onClick={handleSave}
                            className="w-full bg-green-500 hover:bg-green-600 text-black font-bold py-4 rounded-xl mt-4 transition-colors active:scale-95"
                         >
                            {initialProfile ? '保存修改' : '确认绑定'}
                         </button>
                    </div>
                )}
            </div>
        </div>
    );
}
