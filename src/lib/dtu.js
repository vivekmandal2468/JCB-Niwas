import { segmentConcatenatedWord } from "./dtu-names.js";

export const DTU_EMAIL_DOMAIN = "dtu.ac.in";

export const DTU_ROLL_REGEX =
  /^(2K\d{2}|\d{2})\/([A-Z]{2,7}|[AB]\d{1,2})\/\d{1,3}$/i;

const BTECH_BRANCH_LABELS = {
  CSE: "Computer Science & Engineering (CSE)",
  CSDA: "CSE - Data Science & Analytics (CSDA)",
  IT: "Information Technology (IT)",
  ITCY: "IT - Cyber Security (ITCY)",
  ECE: "Electronics & Communication Engg. (ECE)",
  EVDT: "Electronics Engg. - VLSI Design & Tech. (EVDT)",
  EE: "Electrical Engineering (EE)",
  SE: "Software Engineering (SE)",
  MCE: "Mathematics & Computing (MCE)",
  EP: "Engineering Physics (EP)",
  ME: "Mechanical Engineering (ME)",
  MAE: "Mechanical & Automation Engg. (MAE)",
  MAM: "Mechanical Engg. - Automotive (MAM)",
  PIE: "Production & Industrial Engg. (PIE)",
  CHE: "Chemical Engineering (CHE)",
  CE: "Civil Engineering (CE)",
  ENE: "Environmental Engineering (ENE)",
  BT: "Bio-Technology (BT)",
};

// Direct roll branch codes (2K18-2K22, 2023-2024, 2025+ 2nd year)
const DIRECT_BTECH_ROLL_CODES = {
  CO: "CSE",
  CS: "CSE",
  DA: "CSDA",
  IT: "IT",
  CY: "ITCY",
  EC: "ECE",
  VL: "EVDT",
  EE: "EE",
  SE: "SE",
  MC: "MCE",
  EP: "EP",
  ME: "ME",
  AE: "MAM",
  PE: "PIE",
  CH: "CHE",
  CE: "CE",
  EN: "ENE",
  BT: "BT",
};

// 1st-year group maps (2025 vs 2026+; MAE joined as B13 in 2026 shifting B13..B19 down to B14..B20)
const GROUP_MAP_2025 = {
  A01: ["CSE", "Sec 1"],
  A02: ["CSE", "Sec 2"],
  A03: ["CSE", "Sec 3"],
  A04: ["CSE", "Sec 4"],
  A05: ["CSE", "Sec 5"],
  A06: ["CSE", "Sec 6"],
  A07: ["CSDA", "Sec 1"],
  A08: ["IT", "Sec 1"],
  A09: ["IT", "Sec 2"],
  A10: ["ITCY", "Sec 1"],
  A11: ["ECE", "Sec 1"],
  A12: ["ECE", "Sec 2"],
  A13: ["ECE", "Sec 3"],
  A14: ["EVDT", "Sec 1"],
  A15: ["EE", "Sec 1"],
  A16: ["EE", "Sec 2"],
  A17: ["EE", "Sec 3"],
  A18: ["EE", "Sec 4"],
  A19: ["EE", "Sec 5"],
  B01: ["SE", "Sec 1"],
  B02: ["SE", "Sec 2"],
  B03: ["SE", "Sec 3"],
  B04: ["MCE", "Sec 1"],
  B05: ["MCE", "Sec 2"],
  B06: ["MCE", "Sec 3"],
  B07: ["EP", "Sec 1"],
  B08: ["EP", "Sec 2"],
  B09: ["ME", "Sec 1"],
  B10: ["ME", "Sec 2"],
  B11: ["ME", "Sec 3"],
  B12: ["ME", "Sec 4"],
  B13: ["MAM", "Sec 1"],
  B14: ["PIE", "Sec 1"],
  B15: ["CHE", "Sec 1"],
  B16: ["CE", "Sec 1"],
  B17: ["CE", "Sec 2"],
  B18: ["ENE", "Sec 1"],
  B19: ["BT", "Sec 1"],
};

const GROUP_MAP_2026 = {
  ...GROUP_MAP_2025,
  A10: ["ITCY", "Sec 1"],
  B13: ["MAE", "Sec 1"],
  B14: ["MAM", "Sec 1"],
  B15: ["PIE", "Sec 1"],
  B16: ["CHE", "Sec 1"],
  B17: ["CE", "Sec 1"],
  B18: ["CE", "Sec 2"],
  B19: ["ENE", "Sec 1"],
  B20: ["BT", "Sec 1"],
};

const OTHER_PROGRAMME_CODES = {
  // B.Tech Evening
  CEEE: ["B.Tech (Evening)", "Electrical Engineering (CEEE)"],
  CECE: ["B.Tech (Evening)", "Civil Engineering (CECE)"],
  CEME: ["B.Tech (Evening)", "Mechanical Engineering (CEME)"],
  CEEC: ["B.Tech (Evening)", "Electronics & Communication Engg. (CEEC)"],

  // Other UG
  BD: ["B.Des", "Bachelor of Design (BD)"],
  BBA: ["BBA", "Bachelor of Business Administration (BBA)"],
  BAE: ["BA (Hons)", "BA (Hons) Economics (BAE)"],

  // M.Tech
  AFI: ["M.Tech", "M.Tech Artificial Intelligence (AFI)"],
  CSE: ["M.Tech", "M.Tech Computer Science & Engg. (CSE)"],
  CYS: ["M.Tech", "M.Tech Cyber Security (CYS)"],
  DSC: ["M.Tech", "M.Tech Data Science (DSC)"],
  ITY: ["M.Tech", "M.Tech Information Technology (ITY)"],
  SWE: ["M.Tech", "M.Tech Software Engineering (SWE)"],
  VLS: ["M.Tech", "M.Tech VLSI Design & Embedded System (VLS)"],
  SPD: ["M.Tech", "M.Tech Signal Processing & Digital Design (SPD)"],
  PES: ["M.Tech", "M.Tech Power Electronics & Systems (PES)"],
  STE: ["M.Tech", "M.Tech Structural Engineering (STE)"],
  IEM: ["M.Tech", "M.Tech Industrial Engg. & Management (IEM)"],
  BIO: ["M.Tech", "M.Tech Bioinformatics (BIO)"],

  // M.Sc / MA / M.Des
  MSCPHY: ["M.Sc", "M.Sc Physics (MSCPHY)"],
  MSCCHE: ["M.Sc", "M.Sc Chemistry (MSCCHE)"],
  MSCMAT: ["M.Sc", "M.Sc Mathematics (MSCMAT)"],
  MSCBIO: ["M.Sc", "M.Sc Biotechnology (MSCBIO)"],
  MAE: ["MA", "MA Economics (MAE)"],
  MDVC: ["M.Des", "M.Des Visual Communication Design (MDVC)"],
  MDID: ["M.Des", "M.Des Interaction Design (MDID)"],

  // MBA
  DMBA: ["MBA", "MBA - Delhi School of Management (DMBA)"],
  UMBA: ["MBA", "MBA - USME (UMBA)"],
  BMBA: ["MBA", "MBA - Business Analytics (BMBA)"],
  EMBA: ["MBA", "Executive MBA (EMBA)"],

  // PhD
  PHDAC: ["PhD", "PhD - Applied Chemistry (PHDAC)"],
  PHDCO: ["PhD", "PhD - Computer Science & Engg. (PHDCO)"],
  PHDDSM: ["PhD", "PhD - Delhi School of Management (PHDDSM)"],
  PHDEC: ["PhD", "PhD - Electronics & Communication (PHDEC)"],
  PHDBT: ["PhD", "PhD - Biotechnology (PHDBT)"],
};

export function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

export function isDtuEmail(email) {
  const normalized = normalizeEmail(email);
  return normalized.endsWith(`@${DTU_EMAIL_DOMAIN}`);
}

function getBatchYear(batchCode) {
  const upper = batchCode.toUpperCase();
  if (upper.startsWith("2K")) {
    return 2000 + Number(upper.slice(2));
  }
  return 2000 + Number(upper);
}

function splitGroupAndSerial(letter, digits, batchYear) {
  // Exact 5 digits: 2-digit group (01-20) + 3-digit serial (001-999)
  if (digits.length === 5) {
    return {
      rawGroup: `${letter}${digits.slice(0, 2)}`,
      paddedGroup: `${letter}${digits.slice(0, 2)}`,
      serial: digits.slice(2),
    };
  }

  // Exact 4 digits: e.g. 26A1001 (A1 + 001) or 2K22B1536 (B15 + 36)
  if (digits.length === 4) {
    if (batchYear <= 2022 && digits[0] !== "0") {
      const twoDigit = Number(digits.slice(0, 2));
      if (twoDigit >= 10 && twoDigit <= 20) {
        return {
          rawGroup: `${letter}${digits.slice(0, 2)}`,
          paddedGroup: `${letter}${digits.slice(0, 2)}`,
          serial: digits.slice(2),
        };
      }
    }

    return {
      rawGroup: `${letter}${digits[0]}`,
      paddedGroup: `${letter}0${digits[0]}`,
      serial: digits.slice(1),
    };
  }

  // 3 digits: e.g. 2K22A817 (A8 + 17) or 25B701 (B7 + 01)
  if (digits.length === 3) {
    return {
      rawGroup: `${letter}${digits[0]}`,
      paddedGroup: `${letter}0${digits[0]}`,
      serial: digits.slice(1),
    };
  }

  // Fallback for 2-digit or odd compact strings
  const groupNum = digits.slice(0, 1);
  return {
    rawGroup: `${letter}${groupNum}`,
    paddedGroup: `${letter}0${groupNum}`,
    serial: digits.slice(1),
  };
}

function resolveGroupBranch(paddedGroup, rawGroup, batchYear) {
  if (batchYear >= 2026) {
    const entry = GROUP_MAP_2026[paddedGroup];
    if (entry) {
      return {
        programme: "B.Tech",
        branchCode: entry[0],
        branchLabel: BTECH_BRANCH_LABELS[entry[0]] ?? entry[0],
        section: entry[1],
      };
    }
  } else if (batchYear >= 2025) {
    const entry = GROUP_MAP_2025[paddedGroup];
    if (entry) {
      return {
        programme: "B.Tech",
        branchCode: entry[0],
        branchLabel: BTECH_BRANCH_LABELS[entry[0]] ?? entry[0],
        section: entry[1],
      };
    }
  }

  return {
    programme: "B.Tech",
    branchCode: rawGroup,
    branchLabel: `B.Tech 1st Year (Group ${rawGroup})`,
    section: null,
  };
}

function resolveLetterCode(code) {
  if (DIRECT_BTECH_ROLL_CODES[code]) {
    const branchCode = DIRECT_BTECH_ROLL_CODES[code];
    return {
      programme: "B.Tech",
      branchCode,
      branchLabel: BTECH_BRANCH_LABELS[branchCode] ?? branchCode,
    };
  }

  if (OTHER_PROGRAMME_CODES[code]) {
    const [programme, branchLabel] = OTHER_PROGRAMME_CODES[code];
    return { programme, branchCode: code, branchLabel };
  }

  if (code.startsWith("PHD")) {
    const dept = code.slice(3);
    return {
      programme: "PhD",
      branchCode: code,
      branchLabel: dept ? `PhD (${dept})` : "PhD",
    };
  }

  if (code.startsWith("MSC")) {
    const subject = code.slice(3);
    return {
      programme: "M.Sc",
      branchCode: code,
      branchLabel: subject ? `M.Sc (${subject})` : "M.Sc",
    };
  }

  if (code.startsWith("CE") && code.length === 4) {
    return {
      programme: "B.Tech (Evening)",
      branchCode: code,
      branchLabel: `B.Tech Evening (${code.slice(2)})`,
    };
  }

  return {
    programme: null,
    branchCode: code,
    branchLabel: code,
  };
}

/**
 * Parses a DTU roll token either with slashes ("24/CO/042") or compact ("24co042").
 */
export function parseDtuRollToken(rawToken) {
  const token = String(rawToken ?? "").trim();
  if (!token) return null;

  // Slashed format (matches DTU_ROLL_REGEX directly)
  if (DTU_ROLL_REGEX.test(token)) {
    const [batchRaw, codeRaw, serial] = token.toUpperCase().split("/");
    const batchYear = getBatchYear(batchRaw);
    const groupMatch = /^([AB])(\d{1,2})$/.exec(codeRaw);

    if (groupMatch) {
      const letter = groupMatch[1];
      const num = groupMatch[2].padStart(2, "0");
      const resolved = resolveGroupBranch(`${letter}${num}`, codeRaw, batchYear);
      return {
        rollNo: `${batchRaw}/${codeRaw}/${serial}`,
        batch: String(batchYear),
        ...resolved,
      };
    }

    const resolved = resolveLetterCode(codeRaw);
    return {
      rollNo: `${batchRaw}/${codeRaw}/${serial}`,
      batch: String(batchYear),
      ...resolved,
      section: null,
    };
  }

  // Compact email format without slashes (e.g., "24co042", "2k22ae502", "26a1001")
  const compact = token.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const prefixMatch = /^(2K\d{2}|\d{2})([A-Z0-9]+)$/.exec(compact);
  if (!prefixMatch) return null;

  const batchCode = prefixMatch[1];
  const rest = prefixMatch[2];
  const batchYear = getBatchYear(batchCode);

  // Case 1: 1st-year group roll (A/B immediately followed by digits, e.g. A1001, B13001, A01001)
  const groupMatch = /^([AB])(\d{2,5})$/.exec(rest);
  if (groupMatch) {
    const { rawGroup, paddedGroup, serial } = splitGroupAndSerial(
      groupMatch[1],
      groupMatch[2],
      batchYear
    );
    const rollNo = `${batchCode}/${rawGroup}/${serial}`;
    if (!DTU_ROLL_REGEX.test(rollNo)) return null;

    const resolved = resolveGroupBranch(paddedGroup, rawGroup, batchYear);
    return {
      rollNo,
      batch: String(batchYear),
      ...resolved,
    };
  }

  // Case 2: Letter branch/programme code + numeric serial (e.g., SE176, MSCPHY47, CEEE01)
  const codeMatch = /^([A-Z]{2,7})(\d{1,3})$/.exec(rest);
  if (!codeMatch) return null;

  const code = codeMatch[1];
  const serial = codeMatch[2];
  const rollNo = `${batchCode}/${code}/${serial}`;
  if (!DTU_ROLL_REGEX.test(rollNo)) return null;

  const resolved = resolveLetterCode(code);
  return {
    rollNo,
    batch: String(batchYear),
    ...resolved,
    section: null,
  };
}

function formatNameSlug(slug) {
  const cleaned = String(slug ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .replace(/\d+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";

  const words = cleaned.split(" ").flatMap((token) => {
    const cleanAlpha = token.replace(/[^a-zA-Z]/g, "");
    if (!cleanAlpha) return [];
    // Segment concatenated lowercase DTU name strings (e.g. "aaravkumargupta")
    return segmentConcatenatedWord(cleanAlpha);
  });

  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Strips DTU Workspace roll-number prefixes/suffixes from OAuth display names
 * (e.g. "25/IMSBIO/21 Praveen Kumar" -> "Praveen Kumar",
 *       "23_SE_058 DILDAR HOSSAIN" -> "Dildar Hossain")
 * and normalizes ALL-CAPS names into Title Case.
 */
const LEADING_ROLL_RE =
  /^(?:\(\s*)?(?:2k\d{2}|\d{2})[\/_-]?(?:[a-z]{2,8}|[ab]\d{1,2})[\/_-]?\d{1,4}(?:\s*\))?(?:[\s\-–—:|,._]+)+/i;
const TRAILING_ROLL_RE =
  /(?:[\s\-–—:|,._]+)+(?:\(\s*)?(?:2k\d{2}|\d{2})[\/_-]?(?:[a-z]{2,8}|[ab]\d{1,2})[\/_-]?\d{1,4}(?:\s*\))?$/i;

export function cleanDtuDisplayName(rawName = "", fallbackName = "") {
  let cleaned = String(rawName ?? "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned) {
    cleaned = cleaned.replace(LEADING_ROLL_RE, "").replace(TRAILING_ROLL_RE, "").trim();
  }

  if (cleaned && cleaned.includes("_") && !/\s/.test(cleaned)) {
    cleaned = cleaned.replace(/_+/g, " ").trim();
  }

  if (!cleaned) {
    return String(fallbackName ?? "").trim();
  }

  const hasLower = /[a-z]/.test(cleaned);
  const hasUpper = /[A-Z]/.test(cleaned);
  if (hasUpper && !hasLower) {
    cleaned = cleaned
      .split(" ")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  return cleaned;
}

/**
 * Extracts DTU profile metadata from a student email (and optional OAuth/form metadata).
 */
export function parseDtuEmail(email, metadata = {}) {
  const normalized = normalizeEmail(email);
  const isDtu = isDtuEmail(normalized);

  const rawMetaName =
    String(metadata.full_name ?? metadata.name ?? "").trim() || "";
  const avatarUrl =
    String(metadata.avatar_url ?? metadata.picture ?? "").trim() || null;

  if (!normalized.includes("@")) {
    return {
      isDtu: false,
      email: normalized,
      fullName: cleanDtuDisplayName(rawMetaName),
      rollNo: "",
      branch: "",
      branchCode: "",
      programme: null,
      batch: null,
      section: null,
      avatarUrl,
    };
  }

  const localPart = normalized.split("@")[0];
  let nameSlug = localPart;
  let parsedRoll = null;

  const lastUnderscore = localPart.lastIndexOf("_");
  if (isDtu && lastUnderscore > 0) {
    const candidateName = localPart.slice(0, lastUnderscore);
    const candidateRoll = localPart.slice(lastUnderscore + 1);
    const parsed = parseDtuRollToken(candidateRoll);
    if (parsed) {
      nameSlug = candidateName;
      parsedRoll = parsed;
    }
  } else if (isDtu) {
    // Fallback if email is formatted without underscore like name24co042@dtu.ac.in
    const tailMatch = /^(.*?)((?:2k\d{2}|\d{2})(?:[a-z]{2,7}|[ab]\d{1,2})\d{1,3})$/i.exec(
      localPart
    );
    if (tailMatch) {
      const parsed = parseDtuRollToken(tailMatch[2]);
      if (parsed) {
        nameSlug = tailMatch[1];
        parsedRoll = parsed;
      }
    }
  }

  const emailFormattedName = formatNameSlug(nameSlug);
  const metaName = cleanDtuDisplayName(rawMetaName);
  const resolvedName =
    isDtu &&
    emailFormattedName &&
    (!metaName || (!/\s/.test(metaName) && emailFormattedName.includes(" ")))
      ? emailFormattedName
      : metaName || emailFormattedName;

  return {
    isDtu,
    email: normalized,
    nameSlug,
    emailFormattedName,
    fullName: resolvedName,
    rollNo: parsedRoll?.rollNo ?? "",
    branch: parsedRoll?.branchLabel ?? "",
    branchCode: parsedRoll?.branchCode ?? "",
    programme: parsedRoll?.programme ?? null,
    batch: parsedRoll?.batch ?? null,
    section: parsedRoll?.section ?? null,
    avatarUrl,
  };
}
