# Classification Fixes - Rehearsal App

## Issues Fixed

### 1. **Missing `classifyForRehearsal` function**
   - **Problem:** The worker was calling `classifyForRehearsal()` but it didn't exist
   - **Solution:** Created a lightweight classification function in `server/utils/rehearsalClassify.js`

### 2. **Incorrect line filtering - No dialog lines passing filter**
   - **Problem:** All lines were being classified as 'description' instead of 'dialog'
   - **Solution:** Fixed the `isDialog()` function to properly detect dialog following character names

### 3. **Description/action lines included in scenes**
   - **Problem:** Scenes contained ALL lines (description, action, dialog, etc.)
   - **Solution:** Added filtering to only include character names, dialog, and parentheticals

### 4. **Dialog not concatenated with carriage returns**
   - **Problem:** Multi-line dialog wasn't being combined properly
   - **Solution:** When consecutive dialog lines belong to the same character, concatenate with `\n`

## New Implementation

### File: `server/utils/rehearsalClassify.js`

**Simplified classification focused on:**
- ✅ Scene header detection
- ✅ Character name identification  
- ✅ Dialog line classification
- ✅ Filtering out description/action lines
- ✅ Concatenating multi-line dialog

**Output structure:**
```javascript
{
  title: "Script Title",
  totalScenes: 2,
  characters: [
    { name: "JOHN", scenes: [0] },
    { name: "SARAH", scenes: [0, 1] }
  ],
  scenes: [
    {
      sceneNumber: 1,
      sceneHeader: "INT. COFFEE SHOP - DAY",
      characters: ["JOHN", "SARAH"],
      lines: [
        { category: 'character', speaker: 'JOHN', text: 'JOHN', index: 4 },
        { category: 'dialog', speaker: 'JOHN', text: 'Hey, can I get a coffee?', index: 5 },
        { category: 'character', speaker: 'SARAH', text: 'SARAH', index: 7 },
        { category: 'dialog', speaker: 'SARAH', text: 'Sure thing!\nWhat kind?', index: 8 }
      ]
    }
  ]
}
```

## Test Results

**Before fix:**
- Dialog lines: 0 (everything classified as description)
- Lines per scene: Included ALL line types

**After fix:**
- Dialog lines: Correctly identified (3 in scene 1, 1 in scene 2)
- Lines per scene: Only character names, dialog, and parentheticals
- Multi-line dialog: Properly concatenated with `\n`

## Files Changed

1. **Created:** `server/utils/rehearsalClassify.js` - Lightweight classification
2. **Created:** `server/utils/logs/logger.js` - Simple logging utility
3. **Updated:** `server/utils/scan.js` - Improved indentation detection

## Next Steps

The app should now:
1. ✅ Correctly classify dialog vs other line types
2. ✅ Filter out description/action lines
3. ✅ Show only character dialog in rehearsal mode
4. ✅ Concatenate multi-line dialog properly for rendering

