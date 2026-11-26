/**
 * AAROGYA DRISHTI — ITDA Paderu Tribal Geographic Hierarchy
 * Alluri Sitharama Raju (ASR) District, Andhra Pradesh
 * 
 * Provides dependent dropdown mappings:
 * Mandal -> PHC -> Gram Panchayat -> Village -> Habitation
 */

export const TRIBAL_LOCATIONS = {
  'G. Madugula': {
    nameTe: 'జి. మాడుగుల',
    phcs: [
      { id: 'PHC-GMADUGULA', name: 'PHC G. Madugula', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం జి. మాడుగుల' },
      { id: 'PHC-NURMATI', name: 'PHC Nurmati', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం నూర్మతి' },
      { id: 'PHC-VANTHALA', name: 'PHC Vanthala', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం వంతల' },
    ],
    panchayats: {
      'Nurmati GP': {
        nameTe: 'నూర్మతి పంచాయితీ',
        villages: {
          'Nurmati': ['Nurmati Main', 'Gollaveedhi', 'Gondi', 'Kotha Veedhi'],
          'Kothuru': ['Kothuru Main', 'Kothuru Thota'],
          'Peda Garuvu': ['Peda Garuvu Center', 'Garuvu Veedhi'],
          'Chinna Garuvu': ['Chinna Garuvu Hamlet'],
        },
      },
      'Madugula GP': {
        nameTe: 'మాడుగుల పంచాయితీ',
        villages: {
          'G. Madugula': ['Bazaar Veedhi', 'Post Office Veedhi', 'Old Colony'],
          'Bandaveedhi': ['Bandaveedhi Main', 'Kottapalli'],
          'Gondi': ['Gondi Hamlet', 'Dongala Metta'],
        },
      },
      'Vanthala GP': {
        nameTe: 'వంతల పంచాయితీ',
        villages: {
          'Vanthala': ['Vanthala Center', 'Devullu'],
          'Gadabapadu': ['Gadabapadu Main', 'Ramaraju Metta'],
        },
      },
    },
  },
  'Paderu': {
    nameTe: 'పాడేరు',
    phcs: [
      { id: 'PHC-PADERU', name: 'PHC Paderu (Town)', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం పాడేరు' },
      { id: 'PHC-MINUMULURU', name: 'PHC Minumuluru', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం మినుములూరు' },
      { id: 'PHC-KINCHUMANDA', name: 'PHC Kinchumanda', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం కించుమండ' },
    ],
    panchayats: {
      'Paderu Central GP': {
        nameTe: 'పాడేరు సెంట్రల్ పంచాయితీ',
        villages: {
          'Paderu': ['RTC Complex Area', 'ITDA Colony', 'Talari Singi'],
          'Talari Singi': ['Talari Singi Main', 'Peda Veedhi'],
        },
      },
      'Minumuluru GP': {
        nameTe: 'మినుములూరు పంచాయితీ',
        villages: {
          'Minumuluru': ['Coffee Plantation Colony', 'Minumuluru Village'],
          'Kandrum': ['Kandrum Hamlet', 'Gattu Veedhi'],
        },
      },
    },
  },
  'Araku Valley': {
    nameTe: 'అరకు లోయ',
    phcs: [
      { id: 'PHC-ARAKU', name: 'PHC Araku Valley', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం అరకు లోయ' },
      { id: 'PHC-SUNKERAMETTA', name: 'PHC Sunkarametta', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం సుంకరమెట్ట' },
    ],
    panchayats: {
      'Araku GP': {
        nameTe: 'అరకు పంచాయితీ',
        villages: {
          'Araku': ['Araku Center', 'Padmapuram', 'Chaparaiguda'],
          'Padmapuram': ['Garden View Colony', 'Old Padmapuram'],
        },
      },
    },
  },
  'Chintapalli': {
    nameTe: 'చింతపల్లి',
    phcs: [
      { id: 'PHC-CHINTAPALLI', name: 'PHC Chintapalli', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం చింతపల్లి' },
      { id: 'PHC-LOTHUGADDA', name: 'PHC Lothugadda', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం లోతుగడ్డ' },
    ],
    panchayats: {
      'Chintapalli GP': {
        nameTe: 'చింతపల్లి పంచాయితీ',
        villages: {
          'Chintapalli': ['Main Road', 'Forest Quarters', 'Kommangi'],
          'Lothugadda': ['Lothugadda Main', 'Lambasingi Junction'],
        },
      },
    },
  },
  'Hukumpeta': {
    nameTe: 'హుకుంపేట',
    phcs: [
      { id: 'PHC-HUKUMPETA', name: 'PHC Hukumpeta', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం హుకుంపేట' },
      { id: 'PHC-MATTAM', name: 'PHC Mattam', nameTe: 'ప్రాథమిక ఆరోగ్య కేంద్రం మట్టం' },
    ],
    panchayats: {
      'Hukumpeta GP': {
        nameTe: 'హుకుంపేట పంచాయితీ',
        villages: {
          'Hukumpeta': ['Hukumpeta Main', 'Gujjali'],
          'Mattam': ['Mattam Center', 'Kandavani'],
        },
      },
    },
  },
};

export const MANDAL_LIST = Object.keys(TRIBAL_LOCATIONS);
