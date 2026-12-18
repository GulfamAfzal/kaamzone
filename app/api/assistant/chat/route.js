import { NextResponse } from 'next/server';
import { auth } from '@/auth';

const N8N_WEBHOOK_URL = process.env.N8N_ASSISTANT_WEBHOOK_URL;
const N8N_SECRET = process.env.N8N_ASSISTANT_SECRET;

export async function POST(request) {
    try {
        const session = await auth();
        const body = await request.json();

        // Enforce real role from server session if available, fallback to GUEST
        const role = session?.user?.role || body.role || 'GUEST';

        if (!N8N_WEBHOOK_URL) {
            throw new Error("N8N_ASSISTANT_WEBHOOK_URL is not configured in .env.local");
        }

        const response = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-kaamzone-secret': N8N_SECRET || '',
            },
            body: JSON.stringify({
                message: body.message,
                role: role,
                currentPath: body.currentPath || '/'
            }),
        });

        if (!response.ok) {
            console.error("n8n responded with status:", response.status);
            throw new Error('Assistant service error');
        }

        const data = await response.json();
        return NextResponse.json(data);

    } catch (error) {
        console.error("Assistant API Error:", error);
        return NextResponse.json({
            message: "Maaf, abhi thora issue hai. Dobara try karen.",
            steps: [],
            action: null
        }, { status: 500 });
    }
}