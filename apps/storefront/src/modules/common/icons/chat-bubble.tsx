import React from "react"

import { IconProps } from "types/icon"

const ChatBubble: React.FC<IconProps> = ({ size = "16", color = "currentColor", ...attributes }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...attributes}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}

export default ChatBubble
