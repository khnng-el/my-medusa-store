/** "Hỏi trợ lý về sản phẩm này": opens the assistant with a question about this product filled in (not sent). */
export default function AskAboutProduct({ countryCode, title }: { countryCode: string; title: string }) {
  const question = `Mẫu ${title.slice(0, 200)} còn size nào? Mình cao bao nhiêu thì mặc size nào hợp?`
  return (
    <a
      href={`/${countryCode}/assistant?q=${encodeURIComponent(question)}`}
      className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
      data-testid="ask-assistant-about-product"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" strokeLinejoin="round" />
      </svg>
      Hỏi trợ lý về sản phẩm này
    </a>
  )
}
