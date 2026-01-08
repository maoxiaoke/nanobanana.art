# Nano Banana Pro

AI-powered image generation and editing application built with Next.js and Google's Gemini API.

## Features

- **Text-to-Image Generation** - Describe any image and watch it come to life
- **Image Editing** - Upload images and modify them with natural language prompts
- **Conversational Interface** - Refine your creations through multi-turn conversations
- **Configurable Settings** - Adjust aspect ratio (1:1, 4:3, 3:4, 16:9, 9:16), resolution (1K, 2K, 4K), and negative prompts
- **Dark Mode** - Toggle between light and dark themes
- **Drag & Drop Upload** - Easily upload reference images
- **Image Actions** - Download, copy to clipboard, or view fullscreen
- **Prompt History** - Quick access to your recent prompts
- **Keyboard Shortcuts** - `Cmd+K` Settings, `Cmd+D` Dark mode, `Cmd+U` Upload

## Getting Started

### Prerequisites

- Node.js 18+
- A Google Gemini API key with image generation enabled

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env.local` file with your Gemini API key:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000)

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS
- **UI Components**: HextaUI (Radix-based)
- **AI**: Google Gemini API (gemini-2.0-flash-exp)
- **Icons**: Lucide React

## License

MIT
