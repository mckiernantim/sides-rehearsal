const headerRegex =
  /^EXT\.|^INT\.|^INT |^EXT |[0-9]{1,3}INT|[0-9]{1,3}EXT|[0-9]{1,3}[A-Z]{1,3}INT|[0-9]{1,3}[A-Z]{1,3}EXT|OMIT|OMITTED/gm;
const { regexes } = require("./regex");
const sceneNumberRegex = /\(MORE\)|\(CON\'T\)|CONTINUE/;
const acceptableFinalLineOfSceneCategories = [
  "dialog",
  "shot",
  "character",
  "description",
  "parenthetical",
  "short-dialog",
  "first-description",
];
const logger = require("./logs/logger")
const dialogLength = 40;
const fs = require("fs");
const checkCaps = (text) => {
  if (text.toUpperCase() !== text) {
    return false;
  }
  return true;
};
const findAndAddInfoToLine = (line, arr) => {
  if (arr.length > 0) {
    const shiftedValue = arr.shift();
    line.sceneNumberText = shiftedValue;

    return line;
  } else {
    line;
    return line;
  }
};

const extractSceneHeaderPatternFromLine = (line) => {
  const sceneHeaderMatch = line.text.match(
    regexes.sceneHeaderPatterns.repeatingPattern
  );

  if (sceneHeaderMatch) {
    // Extracted scene header information
    const extractedInfo = sceneHeaderMatch[1];

    // Add the extracted information to the line
    line.sceneNumberText = extractedInfo;

    // Remove the first item from the scene header queue
    const shiftedItem = sceneHeaderQueue.shift() || null;

    // Check if the extracted information matches the shifted item
    if (shiftedItem !== extractedInfo) {
      // Handle the case where there's a mismatch (if needed)
      logger.error(
        "Mismatch between scene header queue and extracted information."
      );
    }

    // Do any additional processing or logging as needed

    // Return the extracted information
    return extractedInfo;
  } else {
    // The line doesn't match the scene header pattern
    return null;
  }
};



const findRepeat = (text) => {
  // 12a12a is an example of how our scene headers arrive from SCAN
  let final = [];
  let length = text.length / 2;
  for (let i = 0; i < length; i++) {
    if (text[i] === text[i + length] && text[i] != ".") {
      final.push(text[i]);
    } else return false;
  }
  return final.join("");
};
const checkParen = (text) => {
  return text.match(/(\(.*\))/);
};
const checkPageZero = (page) => {
  for (let i = 0; i < page.length; i++) {
    if (headerCheck(page[i])) {
      return true;
    }
  }
  return false;
};

const sanitizeText = (str) => {
  return str
    .replace("”", '"')
    .replace("“", '"')
    .replace("’", "'")
    .replace("‘", "'")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2026]/g, "...")
    .replace(/revision[0-9].+/gi, "");
};
const removeParen = (text) => {
  return text.replace(/(\(.*\))/, "");
};
const contCheck = (line) => {
  let result;
  // rare case of top of page more
  if (line.yPos < 70 && line.text.match(sceneNumberRegex)) {
    return true;
  }
  line.yPos > 730 && line.text.match(sceneNumberRegex)
    ? (result = true)
    : (result = false);
  return result;
};
const fixPages = (arr) => {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].text.match(/EXT\.|INT\.|INT |EXT /gm)) {
      // find FIRST SCENE AND FIX PAGE NUMBERS IN DATA
      pageNumberDifferential = arr[i].page - 1;
      if (pageNumberDifferential > 0) {
        arr.forEach((line) => {
          line.page = line.page - pageNumberDifferential;
        });
      }
      break;
    }
  }
  // add page-number and page-number-hidden  ONLY if they ARENT THERE
  pageNumber = 0;
  let ind = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i + 1]) {
      let checkText = removeSpaces(arr[i + 1].text);
      if (
        arr[i + 1] &&
        // next page is a larger page number && is all numbers and less that 4 digits and .
        arr[i + 1].page > arr[i].page &&
        !(
          checkText.match(/^[0-9]\.|[0-9][0-9]\.|[0-9][0-9][0-9]\.$/) &&
          checkText.length < 5
        )
      ) {
        arr.splice(i + 1, 0, {
          text: `${arr[i + 1].page}.`,
          index: "",
          category: "page-number",
          xPos: 508,
          pageNumber: "",
        });
        pageNumber++;
        ind++;
        arr.splice(i + 1, 0, {
          text: `${arr[i].page}.`,
          index: "",
          category: "page-number-hidden",
          xPos: 508,
          pageNumber: "",
        });
      }
    }
  }
  // SANITIZE ALL PAGE NUMBERS IF THEY MADE IT THROUGH THE SCAN OR NOT
  pageNumber = 0;
  for (let j = 0; j < arr.length; j++) {
    if (arr[j]) {
      arr[j].index = j;
      if (arr[j].category == "page-number") {
        pageNumber++;
        arr[j].page = pageNumber;
        arr[j].pageNumber = pageNumber;
        arr[j].text = pageNumber.toString() + ".";
      }
    }
  }
};
const parenCheck = (text) => {
  text = removeSpaces(text);
  if (
    text.match(/\(.*\)/) &&
    text[0] === "(" &&
    text[text.length - 1] === ")"
  ) {
    return true;
  }
};
const frontPageCheck = (text) => {
  if (text.page === 0) {
    return true;
  }
  return false;
};
const _addSceneMetaData = (line, data) => {
  // this shoul only deal wiith scene data
  let { sceneIndexForFinal, lastSceneNumber } = data;

  line.sceneIndex = sceneIndexForFinal;
  line.sceneNumberText = lastSceneNumber;
  line.sceneNumber = lastSceneNumber;
  return line;
};
const dateCheck = (text, dateRegex) => {
  return text.match(
    /(\d{1,2}[\/\.\-](?:m{1,2}|d{1,2})[\/\.\-]\d{2,4}|\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{2})/g
  );
};
// constraints
// must be below top of page
// must NOT be repeated string pattern from previous line => 1717 || 11 | 1A1A | 1AB1AB
// must NOT be empty string
function headerCheck(line, prevLine, nextLine) {
    // Check if the line matches common scene header patterns
    const sceneHeaderPattern = /^(EXT\.|INT\.|EXT\/INT\.)/;
    const isSceneHeader = sceneHeaderPattern.test(line.text);

    // Define a set of punctuation marks that could end a header
    const endPunctuation = /[.!?;]$/;

    // Check if the next line is a continuation of the current header
    const isContinuation = nextLine.text && !sceneHeaderPattern.test(nextLine.text) && !endPunctuation.test(nextLine.text.trim());

    // Check for disallowed keywords
    const disallowedKeywords = /LATER|IN THE/;
    const containsDisallowedKeywords = disallowedKeywords.test(line.text);

    // Determine if the line is a valid scene header
    const isValidSceneHeader = isSceneHeader && !containsDisallowedKeywords;

    if (isValidSceneHeader && isContinuation) {
        // Combine current line with the next line
        line.text += ' ' + nextLine.text.trim();
        // Mark the next line as processed to avoid re-checking
        nextLine.processed = true;
    }

    // If not a valid scene header, clear the sceneNumberText
    if (!isValidSceneHeader) {
        line.sceneNumberText = undefined;
    }

    return isValidSceneHeader;
}

function identifyConnectedHeaders(lineArr) {
  for (let i = 0; i < lineArr.length - 1; i++) {
    const currentLine = lineArr[i];
    const nextLine = lineArr[i + 1];
    
    // If we find consecutive scene headers
    if (currentLine.category === "scene-header" && 
        nextLine.category === "scene-header" &&
        nextLine.index === currentLine.index + 1 &&
       
        Math.abs(currentLine.xPos - nextLine.xPos) < 10) {
        
      // Skip if either line is OMITTED or matches scene number pattern
      if ( nextLine.sceneNumberText != currentLine.sceneNumberText ||
        currentLine.text.includes('OMITTED') || 
          nextLine.text.includes('OMITTED') ||
          currentLine.text.match(/^[0-9]+[A-Z]?/) ||
          nextLine.text.match(/^[0-9]+[A-Z]?/)) {
        continue;
      }
      
      // Mark second part as continuation
      nextLine.category = "description";
      console.log(`${nextLine.text} is a continuation of ${currentLine.text}at ${nextLine.index} changing category to description`)
      nextLine.parentHeader = currentLine.index;
    }
  }
}

const removeSpaces = (text) => {
  return text.replace(/\s/g, "");
};
const checkNewPage = (text) => {
  if (text.page > this.pageNumbeer) {
    return true;
  }
};

const isColorText = (text) => {
  // check to see if our text has a regex for color
  const str = text.toLowerCase();
  const scriptColors = [
    /white/,
    /blue/,
    /pink/,
    /yellow/,
    /green/,
    /goldenrod/,
    /buff/,
    /salmon/,
    /cherry/,
    /tan/,
    /ivory/,
    /double/,
  ];
  return scriptColors.find((color) => str.match(color));
};

const fixColorPageNum = (line) => {
  let newText;
  // WE MAY WANT TO ADD THIS TO THE LINE AS WE FIND IT - THE REVISOIN COLOR TEXT
  // Killer Grades has an error where the date is not aded to the date after BLUE
  const pattern =
    line.text.match(
      /(\d{1,2}[\/\.\-](?:m{1,2}|d{1,2})[\/\.\-]\d{2,4}|\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{2})/g
    ) || "";

  if (pattern.length > 1) {
    newText = line.text
      .replace(pattern[0], `  ${pattern[0]}  `)
      .slice(0, -4)
      .trim();
    return newText;
  }
  return isColorText(line.text);
};

const shotCheck = (text) => {
  if (
    text.match(/CUT TO|PAN TO|SMASH CUT|FADE TO|FADE IN|FADE OUT| COLD OPEN:/)
  ) {
    (text.category = "cut-to"), (text.code = 5);
    return true;
  }
};
const checkPunctuation = (text) => {
  let indexToCheck;
  text = removeSpaces(text);
  text = sanitizeText(text);
  text[text.length - 1] === "*" ? (indexToCheck = 2) : (indexToCheck = 1);
  if (
    text.length > 1 &&
    text[text.length - indexToCheck].match(/(!|\.|-|"|\)|\?)/)
  ) {
    return true;
  }
  return false;
};
// RETRURNS the PROPER SCENE HEADER IF THERE IS A PATTERN (which there always is)
const fixSceneNumber = (text, num) => {
  if (num === 0) {
    return 1;
  }
  let regex = /INT|EXT|OMI/;
  let final = [];
  text = removeSpaces(text);
  let index = text.match(regex)?.index || 0;
  // if no scene numbers
  if (index == 0) {
    return num + 1;
  }
  for (let i = 0; i < index; i++) {
    final.push(text[i]);
  }
  return final.join("");
};
function _checkNumberPattern(str) {
  const regex = /^(\d+)?([A-Z]+\. [^\d\n]+?)(\d+)?$/;
  const match = str.match(regex);

  if (match !== null && match[1] && match[3] && match[1] === match[3]) {
    return {
      matched: true,
      bookendNumber: match[1],
      headerWithoutNumbers: match[2],
    };
  } else if (match !== null) {
    return {
      matched: false,
      bookendNumber: null,
      headerWithoutNumbers: match[2],
    };
  } else {
    return { matched: false, bookendNumber: null, headerWithoutNumbers: null };
  }
}

//   ************  10/25 While we are NOT using this we may need to in the future
const getEigths = (start, end) => {
  // we need to calculate the total eights of a page based on some data
  //  each line is 12 px
  //  page starts at 963 px and ends at 69 at the lowest
};
const verifySceneNumbersAreCorrect = (firstHeader) => {
  if (isolateBookendedPattern(firstHeader.text)) {
    return true;
  }
  return false;
};

const _getLastSceneIndex = (
  line,
  sceneIndex,
  lastSceneNumber,
  lastFinalLine,
  lastSceneIndex
) => {
  lastFinalLine = line.index - 1;
  lastSceneIndex =
    sceneIndex > parseInt(lastSceneNumber)
      ? parseInt(lastSceneNumber)
      : sceneIndex;
};
const _recordLastLineOfPreviousScene = (lineArr, lastSceneIndex, line) => {
  lineArr[lastSceneIndex].lastLine = line.index - 1;
};

let charCheck = (text, prevLine) => {
  if (
    checkCaps(removeParen(text)) &&
    prevLine.category !== "character" &&
    text.length < 20 &&
    text.length !== 0 &&
    !checkBlank(text)
  ) {
    return true;
  }
};

const checkBlank = (text) => {
  if (!text) {
    return true; // Return true if the text is empty or undefined.
  } else if (removeSpaces(text).length < 1) {
    return true; // Return true if the text contains only spaces.
  } else {
    return false; // Otherwise, return false as the line is not blank.
  }
};
let perfectStormCheck = (text) => {
  if (text.length > 23 && checkPunctuation(text)) {
    return true;
  }
};
let charParenCheck = (text) => {
  if (text.match(/[A-Z]\s+\(.*\)/) && text.toUpperCase() === text) {
    return true;
  }
};
let castingCheck = (text) => {
  text = removeSpaces(text);
  return text.match(/CASTING|casting/);
};
let dialogCheck = (text, prevLine, lastCharIndex) => {
  if (
    text.length < dialogLength &&
    text.length > 0 &&
    prevLine.category !== "description" &&
    prevLine.category !== "first-description" &&
    prevLine.category !== "short-dialog" &&
    lastCharIndex != null &&
    prevLine &&
    !checkPunctuation(text)
  ) {
    return true;
  }
};
let speakingTest = (text) => {
  if (text.match(/ I |I /) || text.match(regexes.dialog)) {
    return true;
  }
};
let lookBack = (line) => {
  textToTest = line.text + " $%" + line.category + "\n" + textToTest;
  if (lineArr[line.index - 1].category !== "character") {
    lookBack(lineArr[line.index - 1]);
  }
  return lineArr[line.index - 2].text + "\n" + textToTest;
};
let lookForward = (line) => {
  let next = lineArr[line.index + 1];
  textToTest = "";
  if (next.text.length < dialogLength && !charCheck(next.text)) {
    textToTest = textToTest + " $%" + line.category + "\n" + next.text;
    lookForward(next);
  } else if (checkBlank(next.text)) {
    lookForward(next);
  }

  return textToTest;
};
let shortDialogCheck = (text, prevLine) => {
  if (
    text.length < dialogLength &&
    checkPunctuation(text) &&
    (prevLine.category === "dialog" ||
      prevLine.category === "character" ||
      prevLine.category === "parenthetical")
  ) {
    return true;
  }
};
let draftCheck = (line) => {
  let result;
  // need to add in  10.24.19 type dates
  return line.match(/draft|rev\.|revision/gim);
};
let _checkForSceneNumberRepeat = (line) => {
  let pattern = "";
  let result;
  let str = line.toString();
  if (str.includes(" ")) {
    return false;
  }
  for (let i = 0; i < str.length / 2; i++) {
    pattern = pattern + line[i];
  }
  //  check scene  headers wirh numbers and dates for error
  let sanitized = pattern.replace(regexes.specialChars, "");
  let removed = line.replace(regexes.specialCharsRegex, " ");
  removed.match(sanitized + sanitized) ? (result = true) : (result = false);
  return result;
};
let splitNumberCheck = (line) => {
  let pattern = "";
  let result;
  let str = line.toString();
  if (str.includes(" ")) {
    return false;
  }
  for (let i = 0; i < str.length / 2; i++) {
    pattern = pattern + line[i];
  }
  //  check scene  headers wirh numbers and dates for error
  let sanitized = pattern.replace(regexes.specialChars, "");
  let removed = line.replace(regexes.specialCharsRegex, " ");
  removed.match(sanitized + sanitized) ? (result = true) : (result = false);
  return result;
};
let pageNumberCheck = (line) => {
  let checkText = removeSpaces(line.text);
  if (line.yPos > 740) {
    return true;
  }
  if (
    checkText.match(/^[0-9]\.|[0-9][0-9]\.|[0-9][0-9][0-9]\.$/) &&
    checkText.length < 5
  ) {
    return true;
  }
};

function markDuplicateSceneHeaders(lineArr) {
  for (let i = 0; i < lineArr.length - 1; i++) {
    const currentLine = lineArr[i];
    const nextLine = lineArr[i + 1];

    if (currentLine.category === "scene-header" && findRepeat(nextLine.text)) {
      nextLine.skip = "skip";
    }
  }
}

function processSceneHeadersForFinalIfNoSceneHeaderQueue(lineArr) {
  let sceneNumberIndex = 0;
  for (let i = 0; i < lineArr.length - 1; i++) {
    const prevLine = lineArr[i - 1] || null;
    const line = lineArr[i];
    const nextLine = lineArr[i + 1];
    if (
      line.category === "scene-header" &&
      Math.abs(nextLine.yPos - line.yPos) > 10
    ) {
      sceneNumberIndex++;
      if (!line.sceneNumberText) {
        // If no pattern, extract and store the pattern
        line.sceneNumberText = line.sceneNumber || sceneNumberIndex.toString();
      }
    }
  }
}

function shouldUpdateSceneNumber(text) {
  const trimmedText = removeSpaces(text);
  const isSoloNumber = trimmedText.match(regexes.soloNumbers);
  const isShortEnough = trimmedText.length < 7;
  return isSoloNumber && isShortEnough;
}

function processPageNumberCleanup(lineArr, pagesArr, currentScriptState) {
  let { lastSceneNumber, sceneIndexForFinal, pageNumber, finalSceneHeaders } =
    currentScriptState;
  let firstPageNum = lineArr.find((line) => line.category === "page-number");
  if (!firstPageNum) {
    // Handle the case where no page number is found.
    logger.error("No page number found in lineArr");
    return;
  }

  const date = dateCheck(firstPageNum.text) || " ";
  let draft = firstPageNum.text.replace(date, "").match(/[A-Za-z]+/g);
  if (draft) draft = draft.join(" ");
  let prevPageNum;

  lineArr.forEach((line, i) => {
    if (line.category === "page-number" && !prevPageNum) {
      prevPageNum = line?.text;
      if (date || draft) {
        prevPageNum =
          prevPageNum.replace(date, "").replace(/[A-Za-z]+/g, "") ||
          prevPageNum;
      }
    }

    if (line.page > 0 && line.category.includes("page-number")) {
      processPageNumberLine(line, prevPageNum, lineArr, i);
    }

    if (!line.pageNumber && line.page) {
      line.pageNumber = line.page;
    }

    if (line.category === "scene-header") {
      verifyLastLineOfScene(line, finalSceneHeaders, lineArr);
    }
  });

  updateFirstPageNumber(lineArr, finalSceneHeaders);

  let firstPage = lineArr.find((line) => line.category.match("page-number"));
  if (firstPage && firstPage.text.match("2")) {
    firstPage.category = "page-number";
  }

  verifyLastLineOfPages(pagesArr);
}

function verifyLastLineOfScene(line, finalSceneHeaders, lineArr) {
  finalSceneHeaders.push(line.index);
  let target = lineArr[line.lastLine] || lineArr[lineArr.length - 1];
  if (target && target.category.match("page-number")) {
    let found = false;
    let ind = 0;
    while (!found) {
      ind += 1;
      let prevLine = lineArr[target.index - ind];
      if (prevLine && !prevLine.category.match("page-number")) {
        line.lastLine = prevLine.index;
        found = true;
      }
    }
  }
}

function processPageNumberLine(line, prevPageNum, lineArr, index) {
  const localDate = dateCheck(line.text) || " ";

  if (line.text.length > 4) {
    let pattern = line.text.match(/[A-Za-z]+/g);
    const datePageMatch = line.text.match(line.page);

    line.draftColorText = pattern ? pattern.join(" ") + " " + localDate : "";
    line.text = line.text.replace(localDate, " ").replace(/[A-Za-z]\)\(+/g, "");
    if (line.text.length > 3) {
      line.text = line.page + ".";
    }
    line.pageNumberText = line.text;
    line.pageNumber = line.text;
  }

  if (line.yPos < 740) {
    line.category = "page-number-hidden";
    line.subCategory = "hidden";
    if (
      lineArr[index - 1] &&
      lineArr[index - 1].category === "page-number-hidden"
    ) {
      line.category === "hidden";
    }
  } else if (
    prevPageNum &&
    removeSpaces(line.text) === removeSpaces(prevPageNum)
  ) {
    line.category = "page-number-hidden";
  } else {
    line.category = "page-number";
    prevPageNum = line.text;
  }
}

function updateFirstPageNumber(lineArr, finalSceneHeaders) {
  let firstPageNum = "2.";
  let lastSceneFinal = lineArr[lineArr.length - 1].index;
  let finalSceneIndex = finalSceneHeaders[finalSceneHeaders.length - 1];
  if (
    lineArr[lastSceneFinal] &&
    lineArr[lastSceneFinal].category.match("page-number")
  ) {
    let found = false;
    let ind = 0;
    while (!found) {
      ind += 1;
      let line = lineArr[lastSceneFinal - ind];
      if (line && !line.category.match("page-number")) {
        lineArr[finalSceneIndex].lastLine = line.index - ind;
        found = true;
      }
    }
  }
}
// function verifyLastLineOfScene(line, finalSceneHeaders, lineArr) {
//   finalSceneHeaders.push(line.index);
//   let target = lineArr[line.lastLine] || lineArr[lineArr.length - 1];
//   if (target.category.match("page-number")) {
//     let found = false;
//     let ind = 0;
//     while (!found) {
//       ind += 1;
//       if (!lineArr[target.index - ind].category.match("page-number")) {
//         line.lastLine = lineArr[target.index - ind].index;
//         found = true;
//       }
//     }
//   }
// }

function verifyLastLineOfPages(pagesArr) {
  pagesArr.forEach((page) => {
    let last = false;
    let first = false;
    for (let i = 0; i < Math.ceil(page.length / 2); i++) {
      let searchFromBack = page[page.length - 1 - i];
      let searchFromFront = page[i];
      if (!searchFromBack.category.match("page-number") && !last) {
        searchFromBack.lastLineOfPage = true;
        last = true;
      }
      if (!searchFromFront.category.match("page-number") && !first) {
        searchFromFront.firstLineOfPage = true;
        first = true;
      }
      if (first && last) break;
    }
  });
}

function findDuplicates(arr, key) {
  const duplicates = [];
  const map = new Map();
  arr.forEach((item) => {
    const value = item[key];
    if (map.has(value)) {
      duplicates.push(value);
    } else {
      map.set(value, true);
    }
  });
  return duplicates;
}
function handleSceneHeaderLine(line, lineArr, lastFinalLine, lastSceneIndex) {
  if (line.index > 0) {
    if (lastSceneIndex != line.index) {
      let finalLineIndexForPreviousScene = getValidLastLineForScene(
        line,
        lineArr
      );

      // SHORT CIRCUIT HANDLES EDGE CASE OF OMITTED SCENE BEING FIRST ON DIPSHIT SCRIPTS
      lineArr[lastSceneIndex].lastLine =
        finalLineIndexForPreviousScene || line.index;
      lastFinalLine = finalLineIndexForPreviousScene;
      lastSceneIndex = line.index;
    } else lineArr[lastSceneIndex].lastLine = line.index;
    // handle case where omitted is first scene 
  }
}
function hideDuplicates(pageLengths, lineArr, repeats, mappedPages) {
  // repeats.forEach((num) => {
  //   const index = mappedPages.indexOf(num);
  //   pageLengths[index].category = "hidden";
  //   lineArr[index].category = "hidden";
  // });
}
function setPageNumberAttributes(line) {
  if (
    line.category === "page-number" ||
    line.category === "page-number-hidden"
  ) {
    line.pageNumberText = line.text;
    line.hidend = "hideEnd";
    line.cont = "hideCont";
    line.bar = "hideBar";
  }
}
// function setFinalLinesOfEachScene(lineArr) {

//   const lastLinesIndexes = lineArr.map(el =>el.lastLine).ind

//   lastLinesIndexes.forEach(lineInd => {
//     // ittearte backwards from each line until we find a line category we accept
//     for (let i = lineInd; i > 0; i--) {
//       if (acceptableFinalLineOfSceneCategories.includes(lineArr[i]))  {
//         lineArr[lineInd].finalLine =  i
//         break
//       }
//     }
//   })

// }
function setVisibility(line) {
  if (
    line.category === "page-number-hidden" ||
    (line.category !== "page-number" && line !== null)
  ) {
    line.visible = "false";
  } else {
    line.visible = "true";
  }
  if (!line.end) line.end = "hideEnd";
  if (!line.cont) line.cont = "hideCont";
}

function adjustCategoryForParenthetical(line) {
  if (
    line.subCategory === "parenthetical" &&
    line.category === "character" &&
    line !== null
  ) {
    line.category = "parenthetical";
    line.subCategory = "";
  }
}

function clearSceneNumberTextIfNotHeader(line) {
  if (line.sceneNumberText && line.category !== "scene-header") {
    line.sceneNumberText = null; // Fix: use assignment instead of comparison
    console.log(
      `changed sceneNumberText for ${line.text}, ${line.category} at ${line.index}`
    );
  }
}

function removeTrailingSceneNumberText(line) {
  // only matches the end of the line
 let pattern = new RegExp(line.sceneNumberText + "$");
 let newText = line.text.replace(pattern, "");

 line.text = newText;

}

function addScneNumbersIfNeeded(line, ind) {
  if(!line.sceneNumberText && line.category === "scene-header") {
    line.sceneNumberText = ind
  }
}
// figure out why OMITTED scenes are making the next scenes be not recognized as scene headers
      
function refactorLineArr(lineArr, hasSceneNumbers) {
  let lastSceneIndex = 1;
  lineArr.forEach((line, ind) => {
    setPageNumberAttributes(line);
    setVisibility(line);
    adjustCategoryForParenthetical(line);
    
    if (line.category === "scene-header" && !line.sceneNumberText && !hasSceneNumbers) {
      addScneNumbersIfNeeded(line, lastSceneIndex)
      lastSceneIndex++;
      removeTrailingSceneNumberText(line)
    }
  });
}
function removeDuplicates(characters) {
  return [...new Set(characters)];
}

function filterCharacters(characters) {
  return characters.filter((char) => char[0] != "(");
}

function processPageLengths(lineArr) {
  let pageLengths = [];

  for (let i = 0; i < lineArr.length; i++) {
    if (
      lineArr[i + 1] &&
      lineArr[i + 1].page > lineArr[i].page &&
      lineArr[i].page > 0
    ) {
      pageLengths.push(lineArr[i]);
    }
  }

  pageLengths.forEach((page) => {
    page.characters = removeDuplicates(page.characters);
    page.characters = filterCharacters(page.characters);
  });

  return pageLengths;
}

function processLastPageNumber(lastnum, pageLengths) {
  if (lastnum.category == "page-number-hidden") {
    if (draftCheck(lastnum.text)) {
      let length = lastnum.page.toString().length + 1;
      draftText = lastnum.text.slice(0, lastnum.text.length - length);
      lastnum.text = lastnum.text.slice(lastnum.text.length - length);
    }
    lastnum.category = "page-number";
    pageLengths.push(lastnum);
  }
}

function removeLeadingSpaces(char) {
  return char.trim();
}


const addDataToPageNumber = (line, nextLine, lineCount) => {
  line.category = "page-number";
  line.totalLines = lineCount;
  line.characters = [];
  line.xPos = 87;
  lineCount = 1;
  nextLine.subCategory = "first-line";
};

const processDialogLine = (line, lineArr, lastCharIndex, option) => {
  line.category = option === "short" ? "short-dialog" : "dialog";
  line.belongsTo = lastCharIndex;
  if (option === "paren") line.subCategory = "parenthetical";
  if (lastCharIndex && lineArr[lastCharIndex].children) {
    lineArr[lastCharIndex].children.push({
      text: line.text,
      index: line.index,
      pageNumber: line.pageNumber,
    });
  }
  return line;
};
const extractSceneHeaderPatternFromQueue = (lineFromQueue) => {
  const regex = /^(\d+)(.*)\1$/;
  const match = lineFromQueue.match(regex);

  if (match) {
    const repetitions = lineFromQueue.length / match[1].length;
    return match[1] + match[2].repeat(repetitions - 1);
  }

  return null;
};

const updateLastSceneGlobal = (line, lastSceneIndex, lastFinalLine) => {
  return [line.index - 1, line.index];
};
const addDataToSceneHeader = (line, lastSceneNumber, sceneIndex) => {
  let lastScene;
  sceneIndex < parseInt(lastSceneNumber)
    ? (lastScene = parseInt(lastSceneNumber))
    : (lastScene = sceneIndex);

  // Store previous scene number for AI context
  line.previousSceneNumberText = lastSceneNumber;

  // Check if scene header has trailing numbers (e.g., "EXT. NEW YORK - MORNING1")
  const trailingNumberMatch = line.text.match(/(\d+)\s*$/);
  if (trailingNumberMatch && !line.sceneNumberText) {
    const detectedNumber = trailingNumberMatch[1];
    
    // Check if this could be a repeated single digit (e.g., "22" = "2" repeated)
    // Only flag as ambiguous if it's likely a real scene number, not a repeated pattern
    const isLikelySingleDigitRepeat = detectedNumber.length === 2 && 
                                       detectedNumber[0] === detectedNumber[1] &&
                                       parseInt(detectedNumber[0]) <= 9;
    
    // If previous scene was nearby (e.g., prev: "21", current: "22"), it's probably NOT a repeat
    const previousNum = parseInt(lastSceneNumber) || 0;
    const currentNum = parseInt(detectedNumber);
    const isSequential = currentNum === previousNum + 1;
    
    // Only flag if it's NOT an obvious single-digit repeat OR if it's sequential
    if (!isLikelySingleDigitRepeat || isSequential) {
      line.ambiguous = true;
      line.ambiguityReason = 'scene-header-trailing-number';
      line.detectedTrailingNumber = detectedNumber;
      logger.warn(`Scene header with trailing number detected: "${line.text}" - number: ${detectedNumber}, previous: ${lastSceneNumber}`);
    } else {
      logger.debug(`Skipped flagging potential single-digit repeat: "${detectedNumber}" (previous scene: ${lastSceneNumber})`);
    }
  }

  lastSceneNumber = line.sceneNumberText;
  // need to save the index of the scene different from sceneNumberText
  line.sceneIndex = sceneIndex;

  line.bar = "hideBar";
  return [sceneIndex, lastSceneNumber];
};
const updateGlobalPageData = (
  line,
  pageNumber,
  lastPageNum,
  currentPageIndex
) => {
  pageNumber = parseInt(line.text);
  if (isNaN(pageNumber)) pageNumber = line.page;
  lastPageNum = line.text;
  currentPageIndex = line.index;

  return {
    pageNumber: pageNumber,
    lastPageNum: lastPageNum,
    currentPageIndex: currentPageIndex,
  };
};
const processCharData = (line, lineArr, allChars, currentPageIndex) => {
  (line.category = "character"),
    line.text.match(/CONT'D/) ? (line.subCategory = "CON'T") : line;
  line.children = [];
  if (!lineArr[currentPageIndex].characters) {
    lineArr[currentPageIndex].characters = [line.text];
  } else {
    lineArr[currentPageIndex].characters.push(line.text);
  }
  allChars.push(line.text);
  return line.index;
};
function isolateRepeatingPattern(input) {
  const lines = input.text.split("\n");
  let result = [];
  for (const line of lines) {
    const trimmedLine = line.trim();
    const words = trimmedLine.split(/\s+/);

    if (words.length >= 1) {
      const stack = words[0].split(""); // Treat the first word as a stack
      let pattern = trimmedLine.slice(words[0].length).trim().split("");
      let pointer = 0;
      // Iterate backward through the stack, popping off each item
      while (stack.length > 0) {
        const poppedItem = stack.pop();

        // Compare popped item to the last character in the second word
        const lastCharOfSecondWord = pattern[pattern.length - 1];
        if (poppedItem === lastCharOfSecondWord) {
          result.unshift(pattern.pop()[0]); // Iterate the second word
        }
      }
    }
  }
  return result.join("");
}
function getScriptTitleFromPage(lineArr) {
  return lineArr.find(
    (line) =>
      line.yPos < 600 &&
      line.text.length > 1 &&
      line.text.toUpperCase() === line.text
  ).text;
}

function getValidLastLineForScene(line, lineArr) {
  const acceptableLineTypes = [
    "dialog",
    "character",
    "description",
    "first-description",
    "short-dialog",
    "parenthetical",
    "shot",
  ];
  let lastLine = line.index - 1;
  while (
    !acceptableLineTypes.includes(lineArr[lastLine]?.category) &&
    lastLine
  ) {
    lastLine--;
  }
  // this should account for omitted scenes
  return lastLine ? lastLine : line.index;
}

function isolateBookendedPattern(line) {
  const headerOptions = ["INT.", "EXT.", "OMIT", "I/E", `I\E`, "INT", "EXT"];
  for (let option of headerOptions) {
    if (line.includes(option)) {
      const parts = line.split(option);
      if (parts && !parts[0].length) {
        return null;
      }
      const prefix = parts[0].trim();
      const sceneIndicatorAndPostfix = parts.slice(1).join("");
      const trailingPattern = sceneIndicatorAndPostfix.match(prefix);

      if (trailingPattern && trailingPattern[0]) {
        return trailingPattern[0];
      } else {
        // very rare case - we should return whats here rather than nothing
        return prefix;
      }
    }
  }
}

function getHeaderPattern(lineArr, line) {
  const nextLine = lineArr[line.index + 1];
  const length = nextLine.text.length / 2;
  let back = nextLine.text.slice(0, length);
  let front = nextLine.text.slice(length);

  return back === front ? back : null;
}
function generateMockDataAtEndOfScan(script, data) {
  const { allScenes, allLines, individualPages } = data;
  fs.mkdirSync(`./__tests__/script-data/${script}/`, { recursive: true });
  fs.writeFileSync(
    `./__tests__/script-data/${script}/${script}-ScenesData.json`,
    JSON.stringify(allScenes)
  );
  fs.writeFileSync(
    `./__tests__/script-data/${script}/${script}-allLines-mock-data.json`,
    JSON.stringify(allLines)
  );
  fs.writeFileSync(
    `./__tests__/script-data/${script}/${script}-individualPages-mock-data.json`,
    JSON.stringify(individualPages)
  );
}

const hideExtraDraftVersionText = (page) => {
  const versionLines = page.filter((line) => line.category === "version");
  for (let i = 1; i < versionLines.length; i++) {
    versionLines[i].hidden = "hidden";
  }
};

const hideExtraPageNumberText = (page) => {
  const pageNumbers = page.filter((line) => line.category === "page-number");
  for (let i = 1; i < pageNumbers.length; i++) {
    pageNumbers[i].hidden = "hidden";
  }
};
const sanitizeDraftTextAndPageNumber = (page) => {
  // Regex for matching various date formats, with optional surrounding parentheses
  // TODO: Fix regex to properly handle 4-digit years - currently only works with 2-digit years
  // The pattern (\d{2}|\d{4}) matches "21" from "2021" instead of the full year
  const dateRegex = /\(?\d{1,2}[\/\-.]\d{1,2}[\/\-.](\d{2}|\d{4})\)?/;

  if (
    line.pageNumberText &&
    line.pageNumberText.length > line.pageNumber.toString().length
  ) {
    const dateMatch = line.pageNumberText.match(dateRegex);
    if (dateMatch) {
      line.draftText = dateMatch[0]; // Save the matched date as draftText
      line.pageNumberText = line.pageNumberText.replace(dateRegex, "");
    }
    const cleanedPageNumberText = line.pageNumberText.replace(/[^\d.]/g, "");
    if (line.draftText && cleanedPageNumberText !== line.pageNumberText) {
      line.draftText += " " + line.pageNumberText.replace(/[\d.]/g, "");
    }
    line.pageNumberText = cleanedPageNumberText;
  }
};

function getFirstAndLastLinesForEachScene(allScenes, allLines) {
  return allScenes.map((el) => {
    return [el, allLines[el.lastLine] || allLines[allLines.length - 1]];
  });
}

function mapLinesToIndividualPages(allLines) {
  const individualPages = [];

  let currentPageNum = 0;
  let currentPage = [];

  for (let i = 0; i < allLines.length; i++) {
    if (allLines[i].page === currentPageNum) {
      currentPage.push(allLines[i]);
    } else {
      currentPageNum++;
      individualPages.push(currentPage);
      currentPage = [allLines[i]];
    }
  }
  // add last item 
 individualPages.push(currentPage)
  return individualPages;
}

function findCommonXPos(lines) {
    const xPosCounts = {};

    for (const line of lines) {
        if (headerRegex.test(line.text)) {
            xPosCounts[line.xPos] = (xPosCounts[line.xPos] || 0) + 1;
        }
    }

    // Find the xPos with the highest count
    let commonXPos = null;
    let maxCount = 0;
    for (const [xPos, count] of Object.entries(xPosCounts)) {
        if (count > maxCount) {
            maxCount = count;
            commonXPos = parseInt(xPos, 10);
        }
    }

    return commonXPos;
}

function scanDocumentForSceneHeaders(lines, hasSceneNumbers) {
  const sceneHeaders = [];

  for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const nextLine = lines[i + 1] || {};

      if (hasSceneNumbers && line.sceneNumberText) {
        line.category = 'scene-header';
        sceneHeaders.push(line);
        continue;
      }
      // Check if the line matches the header regex
      const matchesHeaderRegex = headerRegex.test(line.text);

      // Check if the line is in all caps
      const isAllCaps = /^[A-Z\s]+$/.test(line.text.trim());

      // Check for a significant yPos gap indicating a blank line
      const yPosGap = nextLine.yPos - line.yPos;
      const isSignificantGap = yPosGap > 20; // Example threshold for a significant gap

      // Exclude lines starting with [VFX or [PRACTICAL]
      const isExcludedTag = /^\[VFX|\[PRACTICAL/.test(line.text);

      // Determine if the line is a scene header
      let isSceneHeader = false;
      let subCategory = null;

      if (hasSceneNumbers) {
          // If the script has scene numbers, ensure the line has a sceneNumberText
          isSceneHeader = matchesHeaderRegex && line.sceneNumberText && !isExcludedTag;
      } else {
          // If the script does not have scene numbers, use all caps and gap checks
          isSceneHeader = (matchesHeaderRegex || (isAllCaps && isSignificantGap)) && !isExcludedTag;
      }

      // Check for OMIT or OMITTED scenes
      if (/OMIT|OMITTED/.test(line.text)) {
          isSceneHeader = true;
          line.subCategory = 'OMITTED';
      }

      if (isSceneHeader) {
        line.category = 'scene-header';
          sceneHeaders.push({ ...line, subCategory });
      } else if (line.category === 'scene-header') {
        line.category = 'description';
      }
  }
  
  if (process.env.NODE_ENV === 'development') {
    let script = lines[0].text;
    const headersLogPreClassify = fs.writeFileSync(
      `./classify-data/${script}-pre-sceneHeaders.json`,
      JSON.stringify(sceneHeaders)
    );
  }
  return sceneHeaders;
}

module.exports = {
  checkCaps,
  contCheck,
  castingCheck,
  sanitizeText,
  removeParen,
  parenCheck,
  frontPageCheck,
  dateCheck,
  shotCheck,
  fixSceneNumber,
  headerCheck,
  findRepeat,
  checkPunctuation,
  verifySceneNumbersAreCorrect,
  _getLastSceneIndex,
  _recordLastLineOfPreviousScene,
  markDuplicateSceneHeaders,
  charCheck,
  checkBlank,
  perfectStormCheck,
  charParenCheck,
  dialogCheck,
  shortDialogCheck,
  _checkForSceneNumberRepeat,
  pageNumberCheck,
  processSceneHeadersForFinalIfNoSceneHeaderQueue,
  refactorLineArr,
  hideDuplicates,
  findDuplicates,
  processPageLengths,
  processLastPageNumber,
  removeLeadingSpaces,
  filterCharacters,
  addDataToPageNumber,
  processDialogLine,
  processCharData,
  updateGlobalPageData,
  updateLastSceneGlobal,
  addDataToSceneHeader,
  removeSpaces,
  splitNumberCheck,
  extractSceneHeaderPatternFromLine,
  extractSceneHeaderPatternFromQueue,
  checkPageZero,
  isolateRepeatingPattern,
  generateMockDataAtEndOfScan,
  hideExtraDraftVersionText,
  hideExtraPageNumberText,
  sanitizeDraftTextAndPageNumber,
  isolateBookendedPattern,
  getHeaderPattern,
  getValidLastLineForScene,
  handleSceneHeaderLine,
  getScriptTitleFromPage,
  mapLinesToIndividualPages,
  getFirstAndLastLinesForEachScene,
  identifyConnectedHeaders,
  scanDocumentForSceneHeaders
};
