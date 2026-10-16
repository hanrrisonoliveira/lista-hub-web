import { Toast } from './Toast'

export function SuccessToast(props: { message: string; onDismiss: () => void }) {
  return <Toast {...props} variant="success" />
}
