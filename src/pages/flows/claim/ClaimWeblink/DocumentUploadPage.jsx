import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaRegClock, FaHourglassHalf, FaCheckCircle } from 'react-icons/fa';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrDocument from '../../../../assets/hero/hdr_document.png';
import { FX, fxCard as FX_CARD } from '../../../../constants/flutterTheme';
import DocumentCameraModal from '../../../../components/modals/DocumentCameraModal';
import { ROUTES } from './routes';
import { usePageLoading } from '../../../../hooks/usePageLoading';

// Dark-glow equivalents of the old light COLORS tokens.
const COLORS = {
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255,255,255,0.6)',
    primary: FX.glow,
    textGreen: '#4ADE80',
    statusCompleted: '#22C55E',
    statusPending: '#FCA5A5',
};
import claimFormIcon from '../../../../assets/icons/claim-form.svg';
import drivingLicenseIcon from '../../../../assets/icons/driving-license.svg';
import registrationCertificateIcon from '../../../../assets/icons/registration-certificate.svg';
import repairEstimateIcon from '../../../../assets/icons/repair-estimate.svg';
import kycIcon from '../../../../assets/icons/kyc.svg';
import phoneIcon from '../../../../assets/icons/phone.svg';
import { getCachedSurveyClaim, getSurveyToken, uploadSurveyFile, SURVEY_DOC_TYPES } from '../../../../services/surveyLinkApi';

const DOC_LIST = [
    { id: 'claim_form', icon: claimFormIcon, bgColor: '#8A64FF40', borderColor: '#8A64FF', label: 'Claim Form', desc: 'Insurance Claim Application Form', required: true },
    { id: 'driving_license', icon: drivingLicenseIcon, bgColor: '#FF787040', borderColor: '#FF7870', label: 'Driving License', desc: 'DL Of Driver At the time of accident', required: true, frontBack: true },
    { id: 'rc', icon: registrationCertificateIcon, bgColor: '#00934840', borderColor: '#009348', label: 'Registration Certificate', desc: 'Registration Certificate of insured vehicle', required: true, frontBack: true },
    { id: 'repair_estimate', icon: repairEstimateIcon, bgColor: '#DB6F3740', borderColor: '#DB6F37', label: 'Repair Estimate', desc: 'Repair estimate of insured vehicle', required: false },
    { id: 'aadhar', icon: kycIcon, bgColor: '#1FA0D940', borderColor: '#1FA0D9', label: 'Aadhar Card', desc: 'Aadhar of the insured Person', required: false, frontBack: true },
    { id: 'pan', icon: kycIcon, bgColor: '#1FA0D940', borderColor: '#1FA0D9', label: 'Pan Card', desc: 'Pan of the insured person', required: true, frontBack: true },
    { id: 'others', icon: phoneIcon, bgColor: '#01A0FE40', borderColor: '#01A0FE', label: 'Others', desc: 'PUC, Fitness, Police papers & any other documents required in support of claim', required: false, isOther: true },
];

// Which modal layout each document uses:
//   isOther   → 'other'     (multiple images + editable name)
//   frontBack → 'frontBack' (Front Side / Back Side)
//   otherwise → 'multiple'  (multiple images, fixed name)
const docModeFor = (doc) => (doc?.isOther ? 'other' : doc?.frontBack ? 'frontBack' : 'multiple');

const extOf = (file) => ({ 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' })[file?.type] || '.jpg';

const DocumentUploadPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const [uploaded, setUploaded] = useState({});
    const [modalVisible, setModalVisible] = useState(false);
    const [activeDoc, setActiveDoc] = useState(null);
    const [pickerSource, setPickerSource] = useState('camera'); // 'camera' | 'gallery'
    // Survey link: every captured document goes straight to the claim's DMS.
    const [dmsSync, setDmsSync] = useState({ pending: 0, done: 0, error: '' });

    const pushToDms = (doc, files) => {
        if (!getSurveyToken()) return;
        const list = files.filter((f) => f && f.name !== undefined && f.size);
        if (!list.length) return;
        setDmsSync((s) => ({ ...s, pending: s.pending + list.length, error: '' }));
        list.forEach(({ file, name }) => {
            uploadSurveyFile(SURVEY_DOC_TYPES[doc.id] || 'other', file, name)
                .then(() => setDmsSync((s) => ({ ...s, pending: s.pending - 1, done: s.done + 1 })))
                .catch((e) => setDmsSync((s) => ({ ...s, pending: s.pending - 1, error: `${name}: ${e.message}` })));
        });
    };

    // Already in the claim's DMS (this survey link, before a reload) -- types used by one document only.
    const serverCounts = getCachedSurveyClaim()?.uploaded ?? {};
    const SERVER_TYPE = { claim_form: 'claim-form', driving_license: 'dl', rc: 'rc', repair_estimate: 'estimate', others: 'other' };
    const SIDES = ['Front Side', 'Back Side'];
    /** Submitted = sent in this survey (both sides for Front/Back documents) or already in the DMS. */
    const isSubmitted = (doc) => {
        const u = uploaded[doc.id];
        if (doc.frontBack) {
            if (u && SIDES.every((s) => u[s])) return true;
            return (serverCounts[SERVER_TYPE[doc.id]] ?? 0) >= 2;
        }
        if (doc.isOther) return (u?.documents?.length ?? 0) > 0 || (serverCounts.other ?? 0) > 0;
        return !!u || (serverCounts[SERVER_TYPE[doc.id]] ?? 0) > 0;
    };
    const completedCount = DOC_LIST.filter(isSubmitted).length;
    const totalCount = DOC_LIST.length;
    const requiredCount = DOC_LIST.filter((d) => d.required).length;
    const optionalCount = DOC_LIST.filter((d) => !d.required).length;
    const progressPercent = Math.round((completedCount / totalCount) * 100);

    const openModal = (doc, source) => {
        setActiveDoc(doc);
        setPickerSource(source);
        setModalVisible(true);
    };

    const handleCapture = (side, file) => {
        if (activeDoc && file instanceof Blob) {
            pushToDms(activeDoc, [{ file, name: `${activeDoc.label} - ${side}${extOf(file)}`, size: file.size }]);
        }
        if (activeDoc) {
            setUploaded((p) => ({
                ...p,
                [activeDoc.id]: {
                    ...(typeof p[activeDoc.id] === 'object' ? p[activeDoc.id] : {}),
                    [side]: file || true,
                },
            }));
        }
    };

    // Multi-image save. 'Other' accumulates a list of named documents (the card
    // lists their names); a fixed-name multi doc just keeps its latest images.
    const handleSaveOther = (name, files) => {
        if (!activeDoc) return;
        const urls = files.map((f) => URL.createObjectURL(f));
        const label = name || activeDoc.label;
        const stamp = Date.now().toString(36);
        pushToDms(activeDoc, files.map((file, i) => ({ file, name: `${label} ${stamp}-${i + 1}${extOf(file)}`, size: file.size })));
        setUploaded((p) => {
            if (activeDoc.isOther) {
                const prevDocs = p[activeDoc.id]?.documents || [];
                const documents = [...prevDocs, { name: label, urls, count: files.length }];
                return { ...p, [activeDoc.id]: { documents, count: documents.length } };
            }
            return { ...p, [activeDoc.id]: { name: label, files, urls, count: files.length } };
        });
    };

    const handleNext = () => {
        navigate(ROUTES.INSPECTION_DETAILS);
    };

    return (
        <div className="min-h-screen flex flex-col" style={{ background: FX.pageGradient }}>
          <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Baked Flutter header */}
            <FlutterHeader src={hdrDocument} onBack={() => navigate(-1)} />

            <div>
                {/* Upload Progress bar + "0 / 7" */}
                <div className="mx-4 mt-4 flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.12)' }}>
                        <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${progressPercent}%`, background: FX.btnGradient, boxShadow: `0 0 10px ${FX.glowSoft}` }}
                        />
                    </div>
                    <span className="text-base font-bold" style={{ color: FX.textWhite }}>{completedCount} / {totalCount}</span>
                </div>

                {/* Document Cards */}
                <div className="flex-1 px-4 mt-4 pb-6 flex flex-col gap-3">
                    {DOC_LIST.map((doc) => {
                        const isDone = isSubmitted(doc);
                        return (
                            <div
                                key={doc.id}
                                className="rounded-2xl p-3" style={{ ...FX_CARD }}>
                                {/* Doc Title Row */}
                                <div className="flex items-center justify-between mb-2" style={{ gap: 8 }}>
                                    <div className="flex items-center gap-3" style={{ minWidth: 0 }}>
                                        <div
                                            className="flex items-center justify-center shrink-0"
                                            style={{ width: 52, height: 52, borderRadius: 12, background: doc.borderColor, boxShadow: `0 6px 16px -6px ${doc.borderColor}` }}
                                        >
                                            <img src={doc.icon} alt={doc.label} style={{ width: 24, height: 24, filter: 'brightness(0) invert(1)' }} />
                                        </div>
                                        <span className="font-bold" style={{ color: FX.textWhite, fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.label}</span>
                                        {!isDone && doc.required ? (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                                                <FaHourglassHalf style={{ color: '#F87171', fontSize: 14 }} />
                                                <span style={{ color: '#F87171', fontSize: 18, fontWeight: 700, lineHeight: 1 }}>*</span>
                                            </span>
                                        ) : null}
                                        {isDone ? <FaCheckCircle style={{ color: FX.green2, fontSize: 18, flexShrink: 0 }} /> : null}
                                    </div>
                                    <span
                                        className="flex items-center gap-1.5 rounded-full shrink-0"
                                        style={{
                                            padding: '6px 14px', fontSize: 14, fontWeight: 600, color: '#fff',
                                            background: isDone
                                                ? 'linear-gradient(90deg, #16A34A, #22C55E)'
                                                : 'linear-gradient(90deg, #F97316, #EF4444)',
                                            boxShadow: isDone ? '0 4px 12px -4px rgba(34,197,94,0.6)' : '0 4px 12px -4px rgba(239,68,68,0.6)',
                                        }}
                                    >
                                        {isDone ? <FaCheckCircle style={{ fontSize: 13 }} /> : <FaRegClock style={{ fontSize: 13 }} />}
                                        {isDone ? 'Submitted' : 'Pending'}
                                    </span>
                                </div>
                                <p className="text-sm mb-3" style={{ color: FX.textMuted, marginLeft: 64 }}>{doc.desc}</p>

                                {/* Others → list of entered document names. */}
                                {doc.isOther && uploaded[doc.id]?.documents?.length > 0 ? (
                                    <div className="flex flex-col gap-1 mb-3 ml-7">
                                        {uploaded[doc.id].documents.map((d, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: COLORS.primary }} />
                                                <span className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>{d.name}</span>
                                                <span className="text-xs" style={{ color: COLORS.textSecondary }}>({d.count} image{d.count !== 1 ? 's' : ''})</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : null}

                                {/* Action Buttons */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => openModal(doc, 'camera')}
                                        style={{ flex: 1, height: 37, borderRadius: 10, border: 'none', background: FX.btnGradient, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: `0 6px 16px -6px ${FX.btnGlow}` }}
                                    >
                                        Camera
                                    </button>
                                    <button
                                        onClick={() => openModal(doc, 'gallery')}
                                        style={{ flex: 1, height: 37, borderRadius: 10, background: 'transparent', color: '#fff', border: `1.5px solid ${FX.border}`, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                                    >
                                        Gallery
                                    </button>
                                </div>
                            </div>
                        );
                    })}

                    {getSurveyToken() && (dmsSync.pending || dmsSync.done || dmsSync.error) ? (
                        <p className="text-sm text-center" style={{ color: dmsSync.error ? '#B91C1C' : COLORS.textPrimary }}>
                            {dmsSync.error
                                ? `Upload failed — ${dmsSync.error}. Please capture it again.`
                                : dmsSync.pending
                                  ? `Uploading ${dmsSync.pending} file(s)...`
                                  : `${dmsSync.done} file(s) uploaded to your claim`}
                        </p>
                    ) : null}
                    <button
                        onClick={handleNext}
                        disabled={dmsSync.pending > 0}
                        style={{ width: '100%', padding: '14px 0', border: 'none', borderRadius: 12, background: FX.btnGradient, color: '#fff', fontSize: 16, fontWeight: 700, cursor: dmsSync.pending > 0 ? 'not-allowed' : 'pointer', opacity: dmsSync.pending > 0 ? 0.5 : 1, boxShadow: `0 8px 20px -6px ${FX.btnGlow}` }}
                    >
                        Next
                    </button>
                </div>

                {/* Document Camera Modal */}
                <DocumentCameraModal
                    visible={modalVisible}
                    docName={activeDoc?.label}
                    source={pickerSource}
                    mode={docModeFor(activeDoc)}
                    onClose={() => setModalVisible(false)}
                    onCapture={handleCapture}
                    onSaveOther={handleSaveOther}
                />
            </div>
          </div>
        </div>
    );
};

export default DocumentUploadPage;
