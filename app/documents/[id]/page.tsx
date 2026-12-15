import { EditorScreen } from "@/src/features/admin/editor-screen";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <><h1>ویرایش مستند</h1><EditorScreen id={(await params).id} /></>;
}
