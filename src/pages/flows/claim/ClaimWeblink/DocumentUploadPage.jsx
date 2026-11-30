import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircleFilled } from '@ant-design/icons';
import AppHeader from '../../../../components/common/AppHeader';
import PageTitleBar from '../../../../components/common/PageTitleBar';
import BottomButton from '../../../../components/common/BottomButton';
import DocumentCameraModal from '../../../../components/modals/DocumentCameraModal';
import { COLORS } from '../../../../constants/theme';
import { ROUTES } from './routes';
import PrimaryButton from '../../../../components/common/PrimaryButton';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import SecondaryButton from '../../../../components/common/SecondaryButton';
import greenTickIcon from '../../../../assets/icons/greenTick.svg';
import pendingIcon from '../../../../assets/icons/pending.svg';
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
        <div className="min-h-screen flex flex-col" >
            {/* Header */}
            <AppHeader />

            {/* Page Title */}
            <PageTitleBar title="Document Upload" subtitle="Upload All Required Documents" />

            <div className="bg-white">
                {/* Upload Progress */}
                <div className="mx-4 mt-4 rounded-2xl p-4 main-bg">
                    <p className="text-sm font-semibold mb-2" style={{ color: COLORS.textPrimary }}>Upload Progress</p>
                    <div className="w-full h-2 rounded-full mb-2 overflow-hidden" style={{ background: '#E2E8F0' }}>
                        <div
                            className="h-2 rounded-full transition-all"
                            style={{ width: `${progressPercent}%`, background: COLORS.primary }}
                        />
                    </div>
                    <p className="text-sm" style={{ color: COLORS.textPrimary }}>
                        {completedCount} Of {totalCount} Completed
                    </p>
                    <p className="text-sm" style={{ color: COLORS.textPrimary }}>
                        {requiredCount} Required {optionalCount} Optional
                    </p>
                </div>

                {/* Document Cards */}
                <div className="flex-1 px-4 mt-4 pb-6 flex flex-col gap-3">
                    {DOC_LIST.map((doc) => {
                        const isDone = isSubmitted(doc);
                        return (
                            <div
                                key={doc.id}
                                className="main-bg rounded-2xl p-3" >
                                {/* Doc Title Row */}
                                <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded border flex items-center justify-center" style={{ borderColor: doc.borderColor, backgroundColor: doc.bgColor }}>
                                            <img src={doc.icon} alt={doc.label} className="w-5 h-5" />
                                        </div>
                                        <span className="font-semibold text-sm" style={{ color: COLORS.textPrimary }}>{doc.label}</span>
                                        {isDone ? (
                                            <img src={greenTickIcon} alt="submitted" className="w-5 h-5" />
                                        ) : (
                                            <img src={pendingIcon} alt="pending" className="w-5 h-5" />
                                        )}
                                    </div>
                                    <span
                                        className="text-sm px-2 py-0.5 rounded-full border"
                                        style={{
                                            color: isDone ? COLORS.textGreen : COLORS.statusPending,
                                            borderColor: isDone ? COLORS.statusCompleted : COLORS.statusPending,
                                            backgroundColor: isDone ? COLORS.statusCompleted + '20' : COLORS.statusPending + '20',
                                        }}
                                    >
                                        {isDone ? 'Submitted' : 'Pending'}
                                    </span>
                                </div>
                                <p className="text-sm mb-3 ml-7" style={{ color: COLORS.textPrimary }}>{doc.desc}</p>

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
                                    <PrimaryButton
                                        label='Camera'
                                        onClick={() => openModal(doc, 'camera')}
                                        className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold"
                                        style={{ width: '181px', height: '37px', }}
                                    />
                                    <SecondaryButton
                                        label='Gallery'
                                        onClick={() => openModal(doc, 'gallery')}
                                        // className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold"
                                        style={{ width: '181px', height: '37px', }}
                                    />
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
                    <BottomButton label="Next" disabled={dmsSync.pending > 0} onClick={handleNext} />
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
    );
};

export default DocumentUploadPage;
