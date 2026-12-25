import { Suspense } from "react";
import UpdatePwd from "@/components/(auth)/Update_pwd"


const UpdatePassword = async () => {
  return <Suspense fallback={null}><UpdatePwd /></Suspense>
}

export default UpdatePassword
