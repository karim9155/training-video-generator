### Component: Dashboard
**File**: `app/page.tsx`
**Change**: Refactored to be a project dashboard. Removed feature grid, added "My Projects" list, "Documents" button, and "Create New Project" button.
**Reason**: UX requirement: "first thing the user should see is just his projects".

### Component: New Project Page
**File**: `app/new-project/page.tsx`
**Change**: Created new page with the feature selection grid (moved from Home).
**Reason**: UX requirement: "create new project button that once clicked it give him to chose what kind of project".

### Component: Layout
**File**: `app/layout.tsx`
**Change**: Removed Sidebar components.
**Reason**: UX requirement: "remove the side nav BAR".

### Component: Narrative Project List
**File**: `components/narrative-project-list.tsx`
**Change**: Added `showHeader` prop to toggle header visibility. Added "Narrative Video" badge to cards. Updated empty state to link to `/new-project`.
**Reason**: Support dashboard view and new flow.

### Component: Document Input
**File**: `components/document-input.tsx`
**Change**: Added `defaultType` prop to skip selection step.
**Reason**: Streamline flow when project type is already known (e.g., from New Project page).

### Component: History Page
**File**: `app/history/page.tsx`
**Change**: Added "Back to Dashboard" button.
**Reason**: Navigation continuity after removing sidebar.
