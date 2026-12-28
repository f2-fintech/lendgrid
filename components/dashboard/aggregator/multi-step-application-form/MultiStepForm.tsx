import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Ban, RotateCcw, UserCheck } from 'lucide-react';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { FormProvider, useFormContext } from './FormContext';
import { Step0Form } from './Step0Form';
import { Step1Form } from './Step1Form';
import { Step2Form } from './Step2Form';
import { Step3Form } from './Step3Form';
import { Step4Form } from './Step4Form';
import { Step1FormData, Step4FormData } from './validation';
import { DOC_KEY_TO_DB_TYPE, COAPP_DOC_KEY_TO_DB_TYPE } from './formConstants';
import { useToast } from '@/hooks/use-toast';
import { getCompanyId } from '@/lib/http-client';
import { decodeJwt, getCookie, normalizeApiUrl } from '@/lib/utils';
import { DesktopStepper } from './DesktopStepper';
import { MobileStepper } from './MobileStepper';

interface MultiStepFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    apiBaseUrl: string;
    providers: string[];
    onSuccess?: () => void;
    /** Guest/public mode props — set when no JWT is available */
    guestCompanyId?: string;
    aggregatorProfileId?: string;
    guestIsOmsEnabled?: boolean;
    guestSource?: string;
}

const allSteps = [
    { id: -1, name: 'Loan Details', icon: '💰' },
    { id: 0, name: 'Basic Details', icon: '📋' },
    { id: 1, name: 'Documents Upload', icon: '📄' },
    { id: 2, name: 'Core Documents', icon: '🆔' },
    { id: 3, name: 'Additional Details', icon: '💼' },
];

export const MultiStepFormContent: React.FC<{
    apiBaseUrl: string;
    providers: string[];
    onClose: () => void;
    onSuccess?: () => void;
    /** Guest/public mode — when set, skips JWT reads entirely */
    guestCompanyId?: string;
    aggregatorProfileId?: string;
    guestIsOmsEnabled?: boolean;
    guestSource?: string;
}> = ({ apiBaseUrl, providers, onClose, onSuccess, guestCompanyId, aggregatorProfileId, guestIsOmsEnabled, guestSource }) => {
    const activeBaseUrl = normalizeApiUrl(apiBaseUrl);
    const {
        activeStep,
        setActiveStep,
        customerId,
        setCustomerId,
        applicationNumber,
        setApplicationNumber,
        formData,
        setFormData,
        nextStep,
        prevStep,
        resetForm,
    } = useFormContext();

    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [completedSteps, setCompletedSteps] = useState<number[]>([]);
    const [skippedSteps, setSkippedSteps] = useState<number[]>([])
    const [showStep0, setShowStep0] = useState(true);
    const [isHydrated, setIsHydrated] = useState(false);
    const [formResetKey, setFormResetKey] = useState(0);
    const [existingCustomerBanner, setExistingCustomerBanner] = useState<{
        id: string;
        name: string;
    } | null>(null);

    // Scroll to top on step change
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [activeStep, showStep0]);

    const token = getCookie("lendgrid_cookie")
    const decoded = decodeJwt(token)
    // Guest mode: use prop directly; authenticated mode: read from JWT
    const isOmsEnabled = guestIsOmsEnabled ?? (decoded?.isOmsEnabled ?? false)
    const roleLower = String(decoded?.role || '').toLowerCase()
    const isOmsSalesSession =
        decoded?.source === 'oms' ||
        roleLower === 'sales' ||
        roleLower === 'lendgrid_sales'
    const omsSalesUserId =
        decoded?.id ??
        decoded?.userId ??
        decoded?.sub ??
        decoded?.salesUserId ??
        decoded?.user_id;

    // Guest mode: use URL-sourced companyId; authenticated mode: read from JWT / localStorage
    const companyId =
        guestCompanyId ??
        (typeof window !== 'undefined' ? getCompanyId() : null);
    const resolvedCompanyId =
        companyId && companyId !== 'all' ? String(companyId) : '';
    const commonHeaders = {
        'Content-Type': 'application/json',
        ...(resolvedCompanyId ? { 'companyid': resolvedCompanyId } : {}),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };

    useEffect(() => {
        const savedCustomerId = localStorage.getItem('loanFormCustomerId');
        const savedAppNumber = localStorage.getItem('loanFormAppNumber');
        const savedFormData = localStorage.getItem('loanFormData');
        const savedActiveStep = localStorage.getItem('activeStep');
        const savedCompleted = localStorage.getItem('loanFormCompletedSteps');
        const savedSkipped = localStorage.getItem('loanFormSkippedSteps');

        let initialSkipped: number[] = [];
        if (savedSkipped) {
            try {
                initialSkipped = JSON.parse(savedSkipped);
                setSkippedSteps(initialSkipped);
            } catch (e) {
                console.error('Error parsing saved skipped steps', e);
            }
        }

        let initialCompleted: number[] = [];
        if (savedCompleted) {
            try {
                initialCompleted = JSON.parse(savedCompleted);
            } catch (e) {
                console.error('Error parsing saved completed steps', e);
            }
        }

        const parsedStep = savedActiveStep ? parseInt(savedActiveStep, 10) : 0;
        if (savedActiveStep) {
            setActiveStep(parsedStep);
        }

        // Backfill completed steps prior to activeStep if not recorded
        if (!isNaN(parsedStep) && parsedStep > 0) {
            for (let s = 0; s < parsedStep; s++) {
                if (!initialCompleted.includes(s) && !initialSkipped.includes(s)) {
                    initialCompleted.push(s);
                }
            }
        }

        // Reconcile with draft keys if present
        if (savedCustomerId || localStorage.getItem('step1CustomerDraft')) {
            if (!initialCompleted.includes(0)) initialCompleted.push(0);
        }
        if (localStorage.getItem('step2UploadedDocs') || localStorage.getItem('step2BankingPassword')) {
            if (!initialCompleted.includes(1) && !initialSkipped.includes(1)) initialCompleted.push(1);
        }
        if (localStorage.getItem('step3UploadedDocs')) {
            if (!initialCompleted.includes(2) && !initialSkipped.includes(2)) initialCompleted.push(2);
        }

        if (initialCompleted.length > 0) {
            setCompletedSteps(initialCompleted);
        }

        if (savedCustomerId) setCustomerId(savedCustomerId);
        if (savedAppNumber) setApplicationNumber(savedAppNumber);
        if (savedFormData) {
            try {
                const parsed = JSON.parse(savedFormData);
                if (parsed.amount) {
                    const cleanAmt = String(parsed.amount).includes('.')
                        ? String(parsed.amount).split('.')[0].replace(/[^0-9]/g, '')
                        : String(parsed.amount).replace(/[^0-9]/g, '');
                    parsed.amount = cleanAmt;
                    if (Array.isArray(parsed.providerAmounts)) {
                        parsed.providerAmounts = parsed.providerAmounts.map((pa: any) => ({
                            ...pa,
                            amount: String(pa.amount).includes('.')
                                ? String(pa.amount).split('.')[0].replace(/[^0-9]/g, '')
                                : String(pa.amount).replace(/[^0-9]/g, '')
                        }));
                    }
                }
                if (parsed.amount && parsed.loanType && parsed.tenure && parsed.providers?.length > 0) {
                    setFormData(parsed);
                    const shouldStartAtStep0 = localStorage.getItem('startAtStep0') === 'true';
                    if (shouldStartAtStep0) {
                        localStorage.removeItem('startAtStep0');
                        setShowStep0(true);
                    } else {
                        setShowStep0(false);
                    }
                }
            } catch (e) {
                console.error('Error parsing saved form data', e);
            }
        }

        setIsHydrated(true);
    }, []);

    // Keep completedSteps in sync with activeStep transitions (e.g. forward navigation)
    useEffect(() => {
        if (!isHydrated || showStep0) return;
        if (activeStep > 0) {
            setCompletedSteps((prev) => {
                const needed: number[] = [];
                for (let s = 0; s < activeStep; s++) {
                    if (!prev.includes(s) && !skippedSteps.includes(s)) {
                        needed.push(s);
                    }
                }
                return needed.length > 0 ? [...prev, ...needed] : prev;
            });
        }
    }, [activeStep, showStep0, skippedSteps, isHydrated]);

    useEffect(() => {
        if (!isHydrated) return;
        localStorage.setItem('activeStep', activeStep.toString());
        if (customerId) {
            localStorage.setItem('loanFormCustomerId', customerId);
        }
        if (applicationNumber) {
            localStorage.setItem('loanFormAppNumber', applicationNumber);
        }
        if (Object.keys(formData).length > 0) {
            localStorage.setItem('loanFormData', JSON.stringify(formData));
        }
        localStorage.setItem('loanFormCompletedSteps', JSON.stringify(completedSteps));
        localStorage.setItem('loanFormSkippedSteps', JSON.stringify(skippedSteps));
    }, [activeStep, customerId, applicationNumber, formData, completedSteps, skippedSteps, isHydrated]);

    const generateApplicationNumber = () => {
        return Math.floor(10000000 + Math.random() * 90000000).toString();
    };

    // API call to register customer
    const registerCustomer = async (
        customerData: any,
    ): Promise<{ id: string; isExisting: boolean; name?: string }> => {
        const response = await fetch(`${activeBaseUrl}/create-customer`, {
            method: 'POST',
            headers: commonHeaders,
            body: JSON.stringify(customerData),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Registration failed');
        }

        const result = await response.json();
        console.log('REGISTER CUSTOMER RESULT:', result);
        return {
            id: String(result.data.id),
            isExisting: Boolean(result?.data?.isExisting),
            name: result?.data?.name,
        };
    };

    // API call to update customer table (name, email, contact, dob, etc.)
    const updateCustomer = async (custId: string | number, custData: any) => {
        try {
            let response = await fetch(`${activeBaseUrl}/update-customer/${custId}`, {
                method: 'PATCH',
                headers: commonHeaders,
                body: JSON.stringify({ id: Number(custId), ...custData }),
            });

            if (!response.ok) {
                response = await fetch(`${activeBaseUrl}/update-customer`, {
                    method: 'PATCH',
                    headers: commonHeaders,
                    body: JSON.stringify({ id: Number(custId), ...custData }),
                });
            }

            if (!response.ok) {
                response = await fetch(`${activeBaseUrl}/update-customer`, {
                    method: 'POST',
                    headers: commonHeaders,
                    body: JSON.stringify({ id: Number(custId), ...custData }),
                });
            }

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                console.warn('[updateCustomer] Warning updating customer:', err);
            }
        } catch (err: any) {
            console.warn('[updateCustomer] Network error updating customer:', err.message);
        }
    };

    // API call to create customer info
    const createCustomerInfo = async (customerId: string | null, infoData: any) => {
        await fetch(`${activeBaseUrl}/create-customer-info`, {
            method: 'POST',
            headers: commonHeaders,
            body: JSON.stringify({
                customer_id: customerId,
                ...infoData,
            }),
        });
        console.log('CREATE CUSTOMER INFO:', {
            customer_id: customerId,
            ...infoData,
        });
    };

    // API call to create application
    const createApplication = async (appData: any) => {
        const response = await fetch(`${activeBaseUrl}/create-application`, {
            method: 'POST',
            headers: commonHeaders,
            body: JSON.stringify(appData),
        });

        const result = await response.json();
        return result.data.applicationId;
    };

    // API call to update existing application
    const updateApplication = async (appId: string | number, appData: any) => {
        let response = await fetch(`${activeBaseUrl}/update-application/${appId}`, {
            method: 'PATCH',
            headers: commonHeaders,
            body: JSON.stringify(appData),
        });

        if (!response.ok && response.status !== 409) {
            response = await fetch(`${activeBaseUrl}/update-application`, {
                method: 'POST',
                headers: commonHeaders,
                body: JSON.stringify({ ...appData, applicationId: appId }),
            });
        }

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message || 'Failed to update application');
        }

        const result = await response.json();
        return result?.data?.applicationId || appId;
    };

    const createLoanTracking = async (applicationId: string) => {
        const response = await fetch(`${activeBaseUrl}/create-loan-tracking`, {
            method: 'POST',
            headers: commonHeaders,
            body: JSON.stringify({
                customer_application_id: applicationId,
                status: 'submitted',
                ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create loan tracking');
        }
    };

    // API call to upload to S3
    const uploadToS3 = async (file: File, folder: string) => {
        const safeFolderName = (folder || file.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
        const uniqueKey = `${Date.now()}_${safeFolderName}`;
        const formData = new FormData();
        formData.append('document', file);
        formData.append('folder', `document/${uniqueKey}`);

        const response = await fetch(`${activeBaseUrl}/upload-to-s3`, {
            method: 'POST',
            headers: {
                ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            },
            body: formData,
        });

        if (!response.ok) {
            let errorText = 'Upload failed';
            try {
                const errData = await response.json();
                errorText = errData.msg || errData.message || `Upload failed with status ${response.status}`;
            } catch {
                if (response.status === 413) {
                    errorText = 'File is too large. Please upload files under 15MB or compress your document.';
                } else if (response.status === 404) {
                    errorText = 'Upload endpoint not found (404). Please contact support.';
                } else {
                    errorText = `Upload error (${response.status})`;
                }
            }
            throw new Error(errorText);
        }

        const result = await response.json();
        if (!result?.data) {
            throw new Error(result?.msg || result?.message || 'Upload server did not return a valid file URL');
        }
        return result.data;
    };

    // API call to create document record
    const createDocument = async (documentData: any) => {
        const payload = {
            ...documentData,
            company_id: documentData.company_id || (resolvedCompanyId ? String(resolvedCompanyId) : undefined),
        };

        const response = await fetch(`${activeBaseUrl}/create-document`, {
            method: 'POST',
            headers: commonHeaders,
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            let errMsg = 'Failed to save document record';
            try {
                const errJson = await response.json();
                errMsg = errJson.msg || errJson.message || errMsg;
            } catch {
                errMsg = `Failed to save document (HTTP ${response.status})`;
            }
            console.error('CREATE DOCUMENT ERROR:', errMsg, payload);
            throw new Error(errMsg);
        }
        console.log('CREATE DOCUMENT SUCCESS:', payload);
    };

    // API call to create customer partners
    const createCustomerPartners = async (partnersData: any[]) => {
        const response = await fetch(`${activeBaseUrl}/create-customer-partners`, {
            method: 'POST',
            headers: commonHeaders,
            body: JSON.stringify(partnersData),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create partners');
        }
        console.log('CREATE PARTNERS:', partnersData);
    };

    // API call to update customer info
    const updateCustomerInfo = async (customerId: string, updates: any) => {
        await fetch(`${activeBaseUrl}/customer-info-update`, {
            method: 'PATCH',
            headers: commonHeaders,
            body: JSON.stringify({
                customer_id: customerId,
                ...updates,
            }),
        });
        console.log('UPDATE CUSTOMER INFO:', {
            customer_id: customerId,
            ...updates,
        });
    };

    const handleStep0Submit = () => {
        setShowStep0(false);
        // The form data is already saved in context by Step0Form
    };

    const handleBackFromStep1 = () => {
        setShowStep0(true);       // show Step-0 again
    };

    // Handler for the "Start Fresh" button in the duplicate banner
    // Clears all form-related localStorage keys, resets context state,
    // and returns the user to the Loan Details screen (Step-0) with empty fields.
    const handleStartFresh = useCallback(() => {
        localStorage.removeItem('activeStep');
        localStorage.removeItem('loanFormCustomerId');
        localStorage.removeItem('loanFormAppNumber');
        localStorage.removeItem('loanFormData');
        localStorage.removeItem('step1CustomerDraft');
        localStorage.removeItem('step2BankingPassword');
        localStorage.removeItem('step2IsPdfProtected');
        localStorage.removeItem('step2UploadedDocs');
        localStorage.removeItem('step3UploadedDocs');
        localStorage.removeItem('loanFormCompletedSteps');
        localStorage.removeItem('loanFormSkippedSteps');
        localStorage.removeItem('editingApplicationId');
        localStorage.removeItem('editingApplicationNumber');
        localStorage.removeItem('originalProvider');
        localStorage.removeItem('step4Salary');
        localStorage.removeItem('step4ExistingEmi');
        localStorage.removeItem('step4ExistingLiability');
        resetForm();
        setShowStep0(true);
        setCompletedSteps([]);
        setSkippedSteps([]);
        setExistingCustomerBanner(null);
        setFormResetKey((k) => k + 1);
    }, [resetForm]);

    const handleClearCreateForm = useCallback(() => {
        handleStartFresh();
        toast({
            title: 'Form Cleared',
            description: 'All application fields have been reset for a fresh entry.',
        });
    }, [handleStartFresh, toast]);

    // Step 1 Submit Handler
    // ─────────────────────────────────────────────────────────────────────────
    // PORTED FROM f2fintech-admin (Step1Form.tsx → create() callback):
    //   At this step we ONLY create/update the customer + customer-info records.
    //   create-application and create-loan-tracking are intentionally deferred
    //   to Step 4 (the final submit), mirroring the admin portal's logic.
    // ─────────────────────────────────────────────────────────────────────────
    const handleStep1Submit = async (data: Step1FormData, existingCustomerId: string) => {
        setIsLoading(true);
        try {
            if (isOmsSalesSession && !resolvedCompanyId) {
                throw new Error('Please select an aggregator before creating the application.');
            }

            const randomFourDigit = 8462;
            const cleanName = (data.name || '').replace(/^(Mr|Mrs|Miss|Dr|Ca)\.?\s+/i, '').trim();
            const fullName = data.title ? `${data.title} ${cleanName}` : (data.name || '').trim();

            // Prepare customer data
            const customerData = {
                title: data.title,
                name: fullName,
                email: data.email,
                contact: data.contact,
                dob: data.dob,
                password: `${cleanName.replace(/\s/g, '')}@${randomFourDigit}`,
                status: 'active',
                ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
            };

            // Register customer or use existing
            let newCustomerId: string = existingCustomerId || customerId || '';
            let customerInfoExists = false;
            let matchedExistingCustomer = false;
            let matchedCustomerName = fullName;

            if (newCustomerId) {
                // Update customer table with new name, email, contact, dob
                await updateCustomer(newCustomerId, {
                    name: fullName,
                    email: data.email,
                    contact: data.contact,
                    dob: data.dob,
                    ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                });

                try {
                    const infoRes = await fetch(`${activeBaseUrl}/customer-info/${newCustomerId}`, {
                        headers: commonHeaders,
                    });
                    if (infoRes.ok) {
                        const resData = await infoRes.json();
                        if (resData.status === 'Success' || resData.data || resData.statusCode === 200) {
                            customerInfoExists = true;
                        }
                    }
                } catch {
                    customerInfoExists = false;
                }
            }

            if (!newCustomerId) {
                const regResult = await registerCustomer(customerData);
                newCustomerId = regResult.id;
                matchedExistingCustomer = regResult.isExisting;
                matchedCustomerName = regResult.name || fullName;
                setCustomerId(newCustomerId);
                if (regResult.isExisting) {
                    setExistingCustomerBanner({
                        id: newCustomerId,
                        name: matchedCustomerName,
                    });
                } else {
                    setExistingCustomerBanner(null);
                }

                // For returning customers, check if customer_info already exists in DB
                try {
                    const infoRes = await fetch(`${activeBaseUrl}/customer-info/${newCustomerId}`, {
                        headers: commonHeaders,
                    });
                    if (infoRes.ok) {
                        const resData = await infoRes.json();
                        if (resData.status === 'Success' || resData.data || resData.statusCode === 200) {
                            customerInfoExists = true;
                        }
                    }
                } catch {
                    customerInfoExists = false;
                }
            }

            // In fresh application creation (not editing/cloning), ensure no stale document cache
            // from an earlier customer/session leaks into Step 2 or Step 3.
            if (typeof window !== 'undefined' && !localStorage.getItem('editingApplicationId')) {
                if (!existingCustomerId || String(existingCustomerId) !== String(newCustomerId)) {
                    localStorage.removeItem('step2UploadedDocs');
                    localStorage.removeItem('step3UploadedDocs');
                    localStorage.removeItem('step2BankingPassword');
                    localStorage.removeItem('step2IsPdfProtected');
                }
            }

            // Create or update customer info (addresses, PAN, employment type, etc.)
            const { title, name, email, contact, dob, ...restData } = data;
            const customerInfoData = {
                ...restData,
                title: data.title,
                ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {})
            };
            if (!customerInfoExists) {
                await createCustomerInfo(newCustomerId, customerInfoData);
            } else {
                await updateCustomerInfo(newCustomerId, customerInfoData);
            }

            // Persist full customer data and employment_type into FormContext formData
            setFormData((prev: any) => ({
                ...prev,
                ...data,
                name: fullName,
                employment_type: data.employment_type,
            }));

            if (typeof window !== 'undefined') {
                localStorage.setItem('step1CustomerDraft', JSON.stringify(data));
            }

            // Use a placeholder so the form can progress without a real app number yet
            setApplicationNumber('pending');
            setCompletedSteps((prev) =>
                prev.includes(0) ? prev : [...prev, 0]
            );

            toast({
                title: matchedExistingCustomer ? 'Existing Customer Found' : 'Success',
                description: matchedExistingCustomer
                    ? `Customer profile (${matchedCustomerName}, ID #${newCustomerId}) already exists and has been linked. Please upload fresh documents for this application.`
                    : 'Basic details submitted successfully',
            });
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to submit basic details',
                variant: 'destructive',
            });
            throw error; // Re-throw to prevent moving to next step
        } finally {
            setIsLoading(false);
        }
    };

    const isInPlaceEditMode = useCallback(() => {
        if (typeof window === 'undefined') return false;
        const editingAppId = localStorage.getItem('editingApplicationId');
        const originalProvider = localStorage.getItem('originalProvider');
        if (!editingAppId || !originalProvider) return false;
        const activeProviders: string[] =
            formData.providers && formData.providers.length > 0 ? formData.providers : [];
        return (
            activeProviders.length === 1 &&
            activeProviders[0].trim().toLowerCase() === originalProvider.trim().toLowerCase()
        );
    }, [formData.providers]);

    // Step 2 Submit Handler (Loan-Specific Document Upload)
    // Uploads files to S3 immediately for fast UX.
    // In-place edit mode links directly to editingApplicationId;
    // fresh create / clone defers create-document to Step 4 so every doc gets the new applicationId.
    const handleStep2Submit = async (
        namedFiles: Record<string, File | null>,
        textFields: Record<string, string>
    ) => {
        if (!customerId) return;

        setIsLoading(true);
        try {
            const editingAppId =
                typeof window !== 'undefined' ? localStorage.getItem('editingApplicationId') : null;
            const linkImmediately = isInPlaceEditMode() && Boolean(editingAppId);
            const cleanPassword = textFields.bankingPassword?.trim();

            const newlyUploaded: Record<string, { url: string; name: string; type?: string }> = {};
            for (const [fieldKey, file] of Object.entries(namedFiles)) {
                if (!file) continue;

                let docType = DOC_KEY_TO_DB_TYPE[fieldKey] || fieldKey;
                if (fieldKey.includes('_aadhaar')) docType = 'aadhaar front';
                if (fieldKey.includes('_pan')) docType = 'pancard';

                const url = await uploadToS3(file, file.name);

                if (linkImmediately && editingAppId) {
                    await createDocument({
                        customer_id: customerId,
                        customer_application_id: Number(editingAppId),
                        document_url: url,
                        type: docType,
                        ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                        ...(cleanPassword ? { pdf_password: cleanPassword } : {}),
                    });
                }

                newlyUploaded[fieldKey] = { url, name: file.name, type: docType };
            }

            if (Object.keys(newlyUploaded).length > 0) {
                try {
                    const raw = localStorage.getItem('step2UploadedDocs');
                    const prev = raw ? JSON.parse(raw) : {};
                    localStorage.setItem('step2UploadedDocs', JSON.stringify({ ...prev, ...newlyUploaded }));
                } catch (e) {}
            }

            // Submit partner details if present
            if (textFields.personDetails) {
                try {
                    const parsedPartners = JSON.parse(textFields.personDetails);
                    if (Array.isArray(parsedPartners) && parsedPartners.length > 0) {
                        const entity = formData.businessEntityType || '';
                        const isPartnership = entity === 'partnership' || entity === 'llp';
                        const role = isPartnership ? 'partner' : 'director';
                        const partnersData = parsedPartners.map((p: any) => ({
                            customer_id: Number(customerId),
                            name: p.name || '',
                            email: p.email || '',
                            aadhaar: p.aadhaar || '',
                            pan: p.pan || '',
                            mobile: p.mobile || '',
                            role,
                            ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                        }));
                        await createCustomerPartners(partnersData);
                    }
                } catch (e) {
                    console.error("Failed to parse personDetails", e);
                }
            }

            // Merge text fields into formData
            if (Object.keys(textFields).length > 0) {
                const updatedFormData = { ...formData, step2TextFields: textFields };
                setFormData(updatedFormData);
            }

            setCompletedSteps((prev) =>
                prev.includes(1) ? prev : [...prev, 1]
            );
        } catch (error: any) {
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    // Step 3 Submit Handler (Profile & Address Proof Documents)
    const handleStep3Submit = async (files: {
        aadharFront: File | null;
        aadharBack: File | null;
        pancard: File | null;
        passportSizePhoto: File | null;
        currentAddressProof: File | null;
        permanentAddressProof: File | null;
        salarySlip?: File | null;
        form26as?: File | null;
    }) => {
        if (!customerId) return;

        setIsLoading(true);
        try {
            const editingAppId =
                typeof window !== 'undefined' ? localStorage.getItem('editingApplicationId') : null;
            const linkImmediately = isInPlaceEditMode() && Boolean(editingAppId);

            const uploads = [
                { key: 'aadharFront', file: files.aadharFront, type: DOC_KEY_TO_DB_TYPE.aadharFront || 'aadhaar front' },
                { key: 'aadharBack', file: files.aadharBack, type: DOC_KEY_TO_DB_TYPE.aadharBack || 'aadhaar back' },
                { key: 'pancard', file: files.pancard, type: DOC_KEY_TO_DB_TYPE.pancard || 'pancard' },
                { key: 'passportSizePhoto', file: files.passportSizePhoto, type: DOC_KEY_TO_DB_TYPE.passportSizePhoto || 'profile photo' },
                { key: 'currentAddressProof', file: files.currentAddressProof, type: DOC_KEY_TO_DB_TYPE.currentAddressProof || 'current address proof' },
                { key: 'permanentAddressProof', file: files.permanentAddressProof, type: DOC_KEY_TO_DB_TYPE.permanentAddressProof || 'current address proof' },
                { key: 'salarySlip', file: files.salarySlip, type: DOC_KEY_TO_DB_TYPE.salarySlip || 'salary slip' },
                { key: 'form26as', file: files.form26as, type: DOC_KEY_TO_DB_TYPE.form26as || 'form 26 as' },
            ];

            const newlyUploaded: Record<string, { url: string; name: string; type?: string }> = {};
            for (const { key, file, type } of uploads) {
                if (file) {
                    const url = await uploadToS3(file, file.name);
                    if (linkImmediately && editingAppId) {
                        await createDocument({
                            customer_id: customerId,
                            customer_application_id: Number(editingAppId),
                            document_url: url,
                            type,
                            ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                        });
                    }
                    newlyUploaded[key] = { url, name: file.name, type };
                }
            }

            if (Object.keys(newlyUploaded).length > 0) {
                try {
                    const raw = localStorage.getItem('step3UploadedDocs');
                    const prev = raw ? JSON.parse(raw) : {};
                    localStorage.setItem('step3UploadedDocs', JSON.stringify({ ...prev, ...newlyUploaded }));
                } catch (e) {}
            }

            setCompletedSteps((prev) =>
                prev.includes(2) ? prev : [...prev, 2]
            );
        } catch (error: any) {
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    // Step 4 Submit Handler
    // ─────────────────────────────────────────────────────────────────────────
    // PORTED FROM f2fintech-admin (Step7Form.tsx → create() callback):
    //   This is the final submit. All deferred APIs that were intentionally
    //   skipped at Step 1 are fired here, once all form data is complete:
    //     1. PATCH /customer-info-update  (salary, EMI, liability, co-app details)
    //     2. POST  /create-application    (one record, providers comma-joined)
    //     3. POST  /create-loan-tracking
    //     4. POST  /upload-to-s3 + /create-document  (certificates, co-app files)
    // ─────────────────────────────────────────────────────────────────────────
    const handleStep4Submit = async (
        data: Step4FormData,
        certificates: File[],
        coAppDetails?: {
            coAppRelation: string;
            coAppEmploymentType: string;
            coAppEmail: string;
            coAppMobile: string;
            coAppMotherName: string;
        },
        coAppFiles?: Record<string, File | null>
    ) => {
        if (!customerId) return;

        setIsLoading(true);
        try {
            if (isOmsSalesSession && !resolvedCompanyId) {
                throw new Error('Please select an aggregator before creating the application.');
            }

            // 1. Update customer info with salary/EMI/liability and co-applicant details
            const customerInfoUpdates: Record<string, any> = {
                salary: data.salary,
                existing_emi: data.existing_emi,
                existing_liability: data.existing_liability,
            };

            if (coAppDetails) {
                if (coAppDetails.coAppRelation) customerInfoUpdates.co_applicant_relation = coAppDetails.coAppRelation;
                if (coAppDetails.coAppEmploymentType) customerInfoUpdates.co_applicant_employment_type = coAppDetails.coAppEmploymentType;
                if (coAppDetails.coAppEmail) customerInfoUpdates.co_applicant_email = coAppDetails.coAppEmail;
                if (coAppDetails.coAppMobile) customerInfoUpdates.co_applicant_contact = coAppDetails.coAppMobile;
                if (coAppDetails.coAppMotherName) customerInfoUpdates.co_applicant_mother_name = coAppDetails.coAppMotherName;
            }

            await updateCustomerInfo(customerId, customerInfoUpdates);

            // 2. Upload Step 4 certificates & co-app documents to S3 once
            const uploadedStep4Docs: Array<{ url: string; type: string }> = [];
            for (const file of certificates) {
                const url = await uploadToS3(file, file.name);
                uploadedStep4Docs.push({ url, type: 'certificate' });
            }

            if (coAppFiles) {
                for (const [docKey, file] of Object.entries(coAppFiles)) {
                    if (file) {
                        const url = await uploadToS3(file, file.name);
                        uploadedStep4Docs.push({
                            url,
                            type: COAPP_DOC_KEY_TO_DB_TYPE[docKey] || docKey,
                        });
                    }
                }
            }

            // Collect Step 2 & Step 3 S3-uploaded docs queued for new/cloned applications
            const queuedStep2Docs: Record<string, { url: string; name: string; type?: string }> = (() => {
                try {
                    const raw = localStorage.getItem('step2UploadedDocs');
                    return raw ? JSON.parse(raw) : {};
                } catch {
                    return {};
                }
            })();
            const queuedStep3Docs: Record<string, { url: string; name: string; type?: string }> = (() => {
                try {
                    const raw = localStorage.getItem('step3UploadedDocs');
                    return raw ? JSON.parse(raw) : {};
                } catch {
                    return {};
                }
            })();
            const cleanBankingPassword =
                (formData.step2TextFields?.bankingPassword ||
                    (typeof window !== 'undefined' ? localStorage.getItem('step2BankingPassword') : '') ||
                    '')?.trim();

            const linkDocsToApplication = async (targetAppId: string | number, includeStep2And3: boolean) => {
                const appIdNum = Number(targetAppId);
                if (includeStep2And3) {
                    for (const [fieldKey, docInfo] of Object.entries(queuedStep2Docs)) {
                        if (!docInfo?.url) continue;
                        let docType = docInfo.type || DOC_KEY_TO_DB_TYPE[fieldKey] || fieldKey;
                        if (fieldKey.includes('_aadhaar')) docType = 'aadhaar front';
                        if (fieldKey.includes('_pan')) docType = 'pancard';
                        await createDocument({
                            customer_id: customerId,
                            customer_application_id: appIdNum,
                            document_url: docInfo.url,
                            type: docType,
                            ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                            ...(cleanBankingPassword && docType === 'bank statement'
                                ? { pdf_password: cleanBankingPassword }
                                : {}),
                        });
                    }
                    for (const [fieldKey, docInfo] of Object.entries(queuedStep3Docs)) {
                        if (!docInfo?.url) continue;
                        const docType = docInfo.type || DOC_KEY_TO_DB_TYPE[fieldKey] || fieldKey;
                        await createDocument({
                            customer_id: customerId,
                            customer_application_id: appIdNum,
                            document_url: docInfo.url,
                            type: docType,
                            ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                        });
                    }
                }
                for (const doc of uploadedStep4Docs) {
                    await createDocument({
                        customer_id: customerId,
                        customer_application_id: appIdNum,
                        document_url: doc.url,
                        type: doc.type,
                        ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                    });
                }
            };

            // 4. Fire the deferred application APIs using data from context
            const activeProviders: string[] =
                formData.providers && formData.providers.length > 0
                    ? formData.providers
                    : ['Default Provider'];

            const primaryLoanType: string =
                formData.loanType || 'personal loan';

            const numericTenure: number = formData.tenure
                ? Number(String(formData.tenure).split(' ')[0])
                : 5;

            const editingAppId = localStorage.getItem('editingApplicationId');
            const originalProvider = localStorage.getItem('originalProvider');

            for (const provider of activeProviders) {
                const providerAmountRecord = formData.providerAmounts?.find((pa: any) => pa.provider === provider);
                const finalAmount = Number(formData.amount) || (providerAmountRecord && providerAmountRecord.amount 
                    ? Number(providerAmountRecord.amount) 
                    : 100000);

                const isSameAsOriginal = Boolean(
                    editingAppId &&
                    originalProvider &&
                    provider.trim().toLowerCase() === originalProvider.trim().toLowerCase()
                );

                const cleanCategory = formData.loanCategory && formData.loanCategory !== 'null' ? formData.loanCategory : 'unsecured';
                const cleanLeadType = formData.leadType && formData.leadType !== 'null' ? formData.leadType : null;

                // Pre-flight duplicate check safeguard before updating or creating
                try {
                    const draft = JSON.parse(localStorage.getItem('step1CustomerDraft') || '{}');
                    const dupCheckResp = await fetch(`${activeBaseUrl}/check-duplicate-application`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            ...(resolvedCompanyId ? { 'companyid': String(resolvedCompanyId) } : {}),
                            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                        },
                        body: JSON.stringify({
                            customerId: customerId ? Number(customerId) : undefined,
                            mobile: draft.contact ? String(draft.contact).trim() : undefined,
                            pan: draft.pan ? String(draft.pan).trim().toUpperCase() : undefined,
                            providers: [provider],
                            excludeApplicationId: editingAppId ? Number(editingAppId) : undefined,
                        }),
                    });
                    if (dupCheckResp.ok) {
                        const dupResult = await dupCheckResp.json();
                        if (dupResult?.data?.isDuplicate) {
                            toast({
                                title: 'Duplicate Application Blocked',
                                description: dupResult.data.message || `An application with lender "${provider}" already exists for this customer within 30 days.`,
                                variant: 'destructive',
                            });
                            setIsSubmitting(false);
                            return;
                        }
                    }
                } catch (dupErr) {
                    console.warn('[MultiStepForm] Duplicate check note:', dupErr);
                }

                if (isSameAsOriginal && editingAppId) {
                    // Provider is same: Update existing application!
                    const updatePayload = {
                        applicationId: Number(editingAppId),
                        amount: finalAmount,
                        tenure: numericTenure,
                        provider: provider,
                        loan_type: primaryLoanType,
                        loan_category: cleanCategory,
                        lead_type: cleanLeadType,
                        existing_loans: JSON.stringify(
                            (formData.existingLoans || []).map((l: any) => ({
                                has_running_loans: l.hasRunningLoans === 'yes' ? 1 : 0,
                                which_loan: l.whichLoan || null,
                                loan_amount: l.loanAmount ? Number(l.loanAmount) : null,
                                running_emi: l.runningEmi ? Number(l.runningEmi) : null,
                            }))
                        ),
                        case_type: formData.caseType || 'fresh',
                        ...(formData.businessEntityType ? { business_entity_type: formData.businessEntityType } : {}),
                        ...(formData.company_official_email ? { company_official_email: formData.company_official_email } : {}),
                        ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                    };

                    await updateApplication(editingAppId, updatePayload);
                    await linkDocsToApplication(editingAppId, false);
                    toast({
                        title: 'Application Updated 🎉',
                        description: `Existing application successfully updated with ${provider}.`,
                        className: 'bg-emerald-600 text-white border-none'
                    });
                } else {
                    // Provider changed or fresh: Create new application!
                    const appNumber = generateApplicationNumber();

                    const applicationPayload = {
                        customer_id: customerId,
                        application_no: appNumber,
                        amount: finalAmount,
                        tenure: numericTenure,
                        provider: provider,
                        loan_type: primaryLoanType,
                        loan_category: cleanCategory,
                        lead_type: cleanLeadType,
                        existing_loans: JSON.stringify(
                            (formData.existingLoans || []).map((l: any) => ({
                                has_running_loans: l.hasRunningLoans === 'yes' ? 1 : 0,
                                which_loan: l.whichLoan || null,
                                loan_amount: l.loanAmount ? Number(l.loanAmount) : null,
                                running_emi: l.runningEmi ? Number(l.runningEmi) : null,
                            }))
                        ),
                        case_type: formData.caseType || 'fresh',
                        source: 'lendgrid',
                        ...(formData.businessEntityType ? { business_entity_type: formData.businessEntityType } : {}),
                        ...(formData.company_official_email ? { company_official_email: formData.company_official_email } : {}),
                        ...(resolvedCompanyId ? { company_id: Number(resolvedCompanyId) } : {}),
                        ...(isOmsSalesSession && omsSalesUserId
                            ? { applied_by: Number(omsSalesUserId) }
                            : {}),
                        ...(aggregatorProfileId ? { aggregator_id: aggregatorProfileId } : {}),
                    };

                    const applicationId = await createApplication(applicationPayload);
                    await createLoanTracking(applicationId);
                    await linkDocsToApplication(applicationId, true);
                    toast({
                        title: 'Application Created 🎉',
                        description: `New application #${appNumber} created with ${provider}.`,
                        className: 'bg-emerald-600 text-white border-none'
                    });
                }
            }

            // Clear localStorage immediately after successful application creation / update
            localStorage.removeItem('activeStep');
            localStorage.removeItem('loanFormCustomerId');
            localStorage.removeItem('loanFormAppNumber');
            localStorage.removeItem('loanFormData');
            localStorage.removeItem('step1CustomerDraft');
            localStorage.removeItem('step2BankingPassword');
            localStorage.removeItem('step2IsPdfProtected');
            localStorage.removeItem('step2UploadedDocs');
            localStorage.removeItem('step3UploadedDocs');
            localStorage.removeItem('loanFormCompletedSteps');
            localStorage.removeItem('loanFormSkippedSteps');
            localStorage.removeItem('editingApplicationId');
            localStorage.removeItem('editingApplicationNumber');
            localStorage.removeItem('originalProvider');
            localStorage.removeItem('step4Salary');
            localStorage.removeItem('step4ExistingEmi');
            localStorage.removeItem('step4ExistingLiability');

            // Reset form context state and local UI state
            resetForm();
            setShowStep0(true);
            setCompletedSteps([]);
            setSkippedSteps([]);

            if (onSuccess) {
                onSuccess();
            }
        } catch (error: any) {
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const currentStepIndex = showStep0 ? 0 : activeStep + 1;
    const progress = ((currentStepIndex) / (allSteps.length - 1)) * 100;

    return (
        <div className="relative flex flex-col lg:flex-row gap-6 min-h-[600px]">
            {/* Mobile Stepper (Visible only on small screens) */}
            <div className="block lg:hidden w-full -mx-4 px-4 sm:mx-0 sm:px-0">
                <MobileStepper
                    allSteps={allSteps}
                    showStep0={showStep0}
                    activeStep={activeStep}
                    completedSteps={completedSteps}
                    skippedSteps={skippedSteps}
                />
            </div>

            {/* Left Side - Form Content */}
            <div className="flex-1 lg:pr-4 space-y-4">
                {isHydrated && typeof window !== 'undefined' && localStorage.getItem('editingApplicationId') ? (
                    <div className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 text-foreground">
                            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shrink-0" />
                            <span>
                                Editing Application <strong className="font-mono font-semibold">#{localStorage.getItem('editingApplicationNumber') || localStorage.getItem('editingApplicationId')}</strong> (Lender: <strong>{localStorage.getItem('originalProvider') || 'N/A'}</strong>). Same lender updates existing application; changing lender creates a new application.
                            </span>
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleStartFresh}
                            className="h-7 text-[11px] text-muted-foreground hover:text-foreground shrink-0"
                        >
                            Cancel / New Application
                        </Button>
                    </div>
                ) : (
                    <div className="flex items-center justify-between gap-3 pb-2 border-b border-border/60">
                        <div>
                            <h2 className="text-base font-semibold text-foreground">New Loan Application</h2>
                            <p className="text-xs text-muted-foreground">Complete all steps or clear the form to start over</p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isLoading}
                            onClick={handleClearCreateForm}
                            className="h-8 gap-1.5 text-xs shrink-0"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Clear Form
                        </Button>
                    </div>
                )}

                {existingCustomerBanner && !(isHydrated && typeof window !== 'undefined' && localStorage.getItem('editingApplicationId')) && (
                    <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 text-foreground">
                            <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>
                                <strong className="text-emerald-400">Existing Customer Found:</strong>{' '}
                                <strong>{existingCustomerBanner.name}</strong> (Customer ID #{existingCustomerBanner.id}) has been linked. Upload fresh documents for this application.
                            </span>
                        </div>
                    </div>
                )}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={showStep0 ? `step0-${formResetKey}` : `${activeStep}-${formResetKey}`}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                    >
                        {showStep0 ? (
                            <Step0Form key={`s0-${formResetKey}`} providers={providers} onSubmit={handleStep0Submit} />
                        ) : (
                            <>
                                {activeStep === 0 && (
                                    <Step1Form key={`s1-${formResetKey}`} onSubmit={handleStep1Submit} isLoading={isLoading} onBack={handleBackFromStep1} apiBaseUrl={activeBaseUrl} onReset={handleStartFresh} />
                                )}
                                {activeStep === 1 && (
                                    <Step2Form
                                        key={`s2-${formResetKey}`}
                                        apiBaseUrl={activeBaseUrl}
                                        onSubmit={handleStep2Submit}
                                        isLoading={isLoading}
                                        onSkip={() => {
                                            setSkippedSteps((prev) =>
                                                prev.includes(1) ? prev : [...prev, 1]
                                            );
                                            nextStep();
                                        }}
                                        onBack={prevStep}
                                    />
                                )}
                                {activeStep === 2 && (
                                    <Step3Form
                                        key={`s3-${formResetKey}`}
                                        apiBaseUrl={activeBaseUrl}
                                        onSubmit={handleStep3Submit}
                                        isLoading={isLoading}
                                        onSkip={() => {
                                            setSkippedSteps((prev) =>
                                                prev.includes(2) ? prev : [...prev, 2]
                                            );
                                            nextStep();
                                        }}
                                    />
                                )}
                                {activeStep === 3 && (
                                    <Step4Form key={`s4-${formResetKey}`} onSubmit={handleStep4Submit} isLoading={isLoading} />
                                )}
                            </>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Right Side - Vertical Progress Stepper */}
            <div className="hidden lg:block w-80 flex-shrink-0 pl-6 border-l border-border">
                <DesktopStepper
                    allSteps={allSteps}
                    showStep0={showStep0}
                    activeStep={activeStep}
                    completedSteps={completedSteps}
                    skippedSteps={skippedSteps}
                />
            </div>
        </div>
    );
};

export const MultiStepFormDialog: React.FC<MultiStepFormDialogProps> = ({
    open,
    onOpenChange,
    apiBaseUrl,
    providers,
    onSuccess,
    guestCompanyId,
    aggregatorProfileId,
    guestIsOmsEnabled,
    guestSource,
}) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto bg-background border-border p-6">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold  text-foreground sr-only">
                        Loan Application Form
                    </DialogTitle>
                </DialogHeader>
                <FormProvider>
                    <MultiStepFormContent
                        apiBaseUrl={apiBaseUrl}
                        providers={providers}
                        onClose={() => onOpenChange(false)}
                        onSuccess={onSuccess}
                        guestCompanyId={guestCompanyId}
                        aggregatorProfileId={aggregatorProfileId}
                        guestIsOmsEnabled={guestIsOmsEnabled}
                        guestSource={guestSource}
                    />
                </FormProvider>
            </DialogContent>
        </Dialog>
    );
};
