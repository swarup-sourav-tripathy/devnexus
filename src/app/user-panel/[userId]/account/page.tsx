"use client"

import { useAuth } from "@/providers/auth-provider";
import { useParams } from "next/navigation";


const Page = () => {
    const { user, isReady } = useAuth();
    const params = useParams<{ userId: string }>();
    if (!isReady || user?.id !== params.userId) return null;

     return (
        <>
       settings
        </>
    ) 
}

export default Page;
