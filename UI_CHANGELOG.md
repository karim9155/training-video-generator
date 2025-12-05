### Component: Global Styles
**File**: `app/globals.css`
**Change**: Updated CSS variables to match myQA.team brand colors (Primary: #009966, etc.) and border radius (0.5rem).
**Reason**: To enforce brand color palette and spacing.
**Before**: OKLCH colors, default radius.
**After**: Hex colors from guidelines, 0.5rem radius.

### Component: Typography
**File**: `app/layout.tsx`
**Change**: Replaced Geist font with Outfit font.
**Reason**: Brand guidelines specify Outfit as the primary font.
**Before**: Geist.
**After**: Outfit.

### Component: Button
**File**: `components/ui/button.tsx`
**Change**: Updated border radius to `rounded-lg` (8px), updated hover states and colors.
**Reason**: Match button specs (8px radius, specific colors).
**Before**: `rounded-md`, default shadcn colors.
**After**: `rounded-lg`, brand colors.

### Component: Card
**File**: `components/ui/card.tsx`
**Change**: Updated border radius to `rounded-2xl` (16px), padding to `p-8` (2rem), added hover effects.
**Reason**: Match card specs (16px radius, 2rem padding).
**Before**: `rounded-xl`, `p-6`.
**After**: `rounded-2xl`, `p-8`.

### Component: Input / Textarea
**File**: `components/ui/input.tsx`, `components/ui/textarea.tsx`
**Change**: Updated border radius to `rounded-lg`, height to `h-12` (Input), focus ring color to Primary.
**Reason**: Match input specs.
**Before**: `rounded-md`, `h-9`.
**After**: `rounded-lg`, `h-12`.

### Component: Header
**File**: `components/header.tsx`
**Change**: Updated layout to `max-w-[1200px]`, added logo placeholder text with brand styling.
**Reason**: Match header guidelines and container width.
**Before**: `max-w-4xl`, light font.
**After**: `max-w-[1200px]`, bold font, brand colors.

### Component: Home Page
**File**: `app/page.tsx`
**Change**: Updated container width, replaced hardcoded colors with brand colors, updated card hover effects.
**Reason**: Ensure consistency on the landing page.
**Before**: Hardcoded tailwind colors (blue-500, etc.).
**After**: Semantic brand colors (primary).

### Component: Narrative Editor
**File**: `components/narrative-editor.tsx`
**Change**: Replaced hardcoded purple/blue colors with brand primary colors.
**Reason**: Remove non-brand colors.
**Before**: `bg-purple-600`, `text-blue-600`.
**After**: `bg-primary`, `text-primary`.

### Component: Document Input
**File**: `components/document-input.tsx`
**Change**: Replaced hardcoded gradients and green colors with brand primary colors.
**Reason**: Remove non-brand colors.
**Before**: Gradients, `text-green-600`.
**After**: `bg-primary`, `text-primary`.

### Component: Dialog / Alert Dialog
**File**: `components/ui/dialog.tsx`, `components/ui/alert-dialog.tsx`
**Change**: Updated border radius to `rounded-2xl` to match Cards.
**Reason**: Consistency with Card styling.
**Before**: `rounded-lg`.
**After**: `rounded-2xl`.

### Component: Results Page
**File**: `components/results-page.tsx`
**Change**: Replaced hardcoded blue/green/red colors with brand primary/destructive colors. Updated input focus states to use primary color.
**Reason**: Remove non-brand colors and ensure consistent focus states.
**Before**: `bg-blue-500`, `text-green-800`, `focus:ring-foreground`.
**After**: `bg-primary`, `text-primary`, `focus:ring-primary`.
