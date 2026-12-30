"use client";

import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { useLoanProviders } from '@/hooks/use-loan-providers';
import { normalizeApiUrl } from '@/lib/utils';
import MultiStepFormPage from '@/components/dashboard/aggregator/multi-step-application-form/MultiStepFormPage';

function NewApplicationFormContent() {
    const { loading, role, user } = useAuth();
    const { providers: apiProviders } = useLoanProviders(1, 100);
    const searchParams = useSearchParams();

    const providerList = useMemo(() => {
        const seen = new Set<string>(['let f2 fintech decide your lender']);
        const list = ['Let F2 Fintech decide your lender'];
        for (const p of apiProviders) {
            const title = p.title?.trim();
            if (title && !seen.has(title.toLowerCase())) {
                seen.add(title.toLowerCase());
                list.push(title);
            }
        }
        return list;
    }, [apiProviders]);

    const partnerId = searchParams.get('partnerId') || searchParams.get('aggregatorProfileId') || undefined;
    const companyId = searchParams.get('companyId') || undefined;
    const partnerName = searchParams.get('partnerName') || undefined;

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    const directEmployee = role === 'lendgrid_sales' && !partnerId && !companyId;
    if (directEmployee && (!Number.isSafeInteger(Number(user?.omsUserId)) || Number(user.omsUserId) <= 0)) {
        return <p role="alert">Employee ID unavailable. Please sign in again.</p>;
    }

    // For aggregator_member, route requests through lendgrid-server proxy (NEXT_PUBLIC_API_BASE_URL).
    // For other roles (like OMS Sales), route directly to f2fintech-server (NEXT_PUBLIC_WEB_URL).
    const apiBaseUrl = role === 'aggregator_member'
        ? normalizeApiUrl(process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000')
        : normalizeApiUrl(process.env.NEXT_PUBLIC_WEB_URL || 'http://localhost:8080');

    return (
        <MultiStepFormPage
            apiBaseUrl={apiBaseUrl}
            providers={providerList}
            guestCompanyId={directEmployee && !user?.isSales ? '101' : companyId}
            aggregatorProfileId={partnerId}
            partnerName={partnerName}
            guestIsOmsEnabled={role === 'lendgrid_sales' || !!partnerId}
            guestSource={role === 'lendgrid_sales' ? 'oms' : undefined}
            onSuccess={() => {
                if (role === 'lendgrid_sales') {
                    window.location.href = directEmployee && user?.isSales ? '/lendgrid-sales' : '/lendgrid-sales/partners';
                } else {
                    window.location.href = '/aggregator/applications';
                }
            }}
        />
    );
}

export default function NewApplicationPage() {
    return (
        <Suspense fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        }>
            <NewApplicationFormContent />
        </Suspense>
    );
}

