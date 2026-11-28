export interface IndianCityDirectoryEntry {
  name: string;
  state: string;
  civicBody: string;
  powerUtility: string;
  defaultWard: string;
  lat: number;
  lng: number;
  zoom?: number;
}

export interface CityInfo {
  civicBody: string;
  powerUtility: string;
  defaultWard: string;
  sampleCoords: string;
  lat: number;
  lng: number;
  zoom: number;
  state?: string;
}

/**
 * Comprehensive directory of 220+ cities & district headquarters across all Indian States & UTs.
 * Citizens can select any listed city, search live for any Indian town/village, or auto-detect via GPS.
 */
export const INDIAN_CITY_DIRECTORY: IndianCityDirectoryEntry[] = [
  // Metro & Tier-1 Hubs
  { name: 'Bengaluru', state: 'Karnataka', civicBody: 'Bruhat Bengaluru Mahanagara Palike (BBMP)', powerUtility: 'BESCOM (Bangalore Electricity Supply Company)', defaultWard: 'Ward 112 · Domlur', lat: 12.9716, lng: 77.5946 },
  { name: 'Mumbai', state: 'Maharashtra', civicBody: 'Brihanmumbai Municipal Corporation (BMC)', powerUtility: 'BEST / Adani Electricity Mumbai', defaultWard: 'H/West Ward · Bandra West', lat: 19.076, lng: 72.8777 },
  { name: 'Delhi NCR', state: 'Delhi', civicBody: 'Municipal Corporation of Delhi (MCD)', powerUtility: 'BSES Rajdhani / Tata Power DDL', defaultWard: 'Ward 144 · Lajpat Nagar', lat: 28.6139, lng: 77.209 },
  { name: 'Hyderabad', state: 'Telangana', civicBody: 'Greater Hyderabad Municipal Corporation (GHMC)', powerUtility: 'TGSPDCL Electrical Circle', defaultWard: 'Circle 18 · Jubilee Hills', lat: 17.385, lng: 78.4867 },
  { name: 'Pune', state: 'Maharashtra', civicBody: 'Pune Municipal Corporation (PMC)', powerUtility: 'MSEDCL Pune Urban Division', defaultWard: 'Ward 15 · Kothrud', lat: 18.5204, lng: 73.8567 },
  { name: 'Chennai', state: 'Tamil Nadu', civicBody: 'Greater Chennai Corporation (GCC)', powerUtility: 'TANGEDCO Chennai Metro', defaultWard: 'Zone 13 · Adyar', lat: 13.0827, lng: 80.2707 },
  { name: 'Kolkata', state: 'West Bengal', civicBody: 'Kolkata Municipal Corporation (KMC)', powerUtility: 'CESC Limited', defaultWard: 'Ward 63 · Park Street', lat: 22.5726, lng: 88.3639 },
  { name: 'Ahmedabad', state: 'Gujarat', civicBody: 'Ahmedabad Municipal Corporation (AMC)', powerUtility: 'Torrent Power Ahmedabad', defaultWard: 'Navrangpura Ward', lat: 23.0225, lng: 72.5714 },

  // Andhra Pradesh
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', civicBody: 'Greater Visakhapatnam Municipal Corporation (GVMC)', powerUtility: 'APEPDCL', defaultWard: 'Zone 4 · MVP Colony', lat: 17.6868, lng: 83.2185 },
  { name: 'Vijayawada', state: 'Andhra Pradesh', civicBody: 'Vijayawada Municipal Corporation (VMC)', powerUtility: 'APCPDCL', defaultWard: 'Circle 2 · Benz Circle', lat: 16.5062, lng: 80.648 },
  { name: 'Guntur', state: 'Andhra Pradesh', civicBody: 'Guntur Municipal Corporation (GMC)', powerUtility: 'APCPDCL', defaultWard: 'Ward 12 · Brodipet', lat: 16.3067, lng: 80.4365 },
  { name: 'Tirupati', state: 'Andhra Pradesh', civicBody: 'Tirupati Municipal Corporation (TMC)', powerUtility: 'APSPDCL', defaultWard: 'Ward 18 · Korlagunta', lat: 13.6288, lng: 79.4192 },
  { name: 'Kakinada', state: 'Andhra Pradesh', civicBody: 'Kakinada Municipal Corporation (KMC)', powerUtility: 'APEPDCL', defaultWard: 'Ward 9 · Suryaraopeta', lat: 16.9891, lng: 82.2475 },
  { name: 'Nellore', state: 'Andhra Pradesh', civicBody: 'Nellore Municipal Corporation (NMC)', powerUtility: 'APSPDCL', defaultWard: 'Ward 14 · Magunta Layout', lat: 14.4426, lng: 79.9865 },
  { name: 'Kurnool', state: 'Andhra Pradesh', civicBody: 'Kurnool Municipal Corporation (KMC)', powerUtility: 'APSPDCL', defaultWard: 'Ward 6 · Ashok Nagar', lat: 15.8281, lng: 78.0373 },
  { name: 'Rajamahendravaram', state: 'Andhra Pradesh', civicBody: 'Rajahmundry Municipal Corporation (RMC)', powerUtility: 'APEPDCL', defaultWard: 'Ward 10 · Danavaipeta', lat: 17.0005, lng: 81.804 },
  { name: 'Anantapur', state: 'Andhra Pradesh', civicBody: 'Anantapur Municipal Corporation', powerUtility: 'APSPDCL', defaultWard: 'Ward 8 · Sai Nagar', lat: 14.6819, lng: 77.6006 },
  { name: 'Kadapa', state: 'Andhra Pradesh', civicBody: 'Kadapa Municipal Corporation', powerUtility: 'APSPDCL', defaultWard: 'Ward 11 · Seven Roads', lat: 14.4673, lng: 78.8242 },
  { name: 'Eluru', state: 'Andhra Pradesh', civicBody: 'Eluru Municipal Corporation', powerUtility: 'APEPDCL', defaultWard: 'Ward 15 · Powerpet', lat: 16.7107, lng: 81.0952 },
  { name: 'Ongole', state: 'Andhra Pradesh', civicBody: 'Ongole Municipal Corporation', powerUtility: 'APCPDCL', defaultWard: 'Ward 7 · Kurnool Road', lat: 15.5057, lng: 80.0499 },
  { name: 'Vizianagaram', state: 'Andhra Pradesh', civicBody: 'Vizianagaram Municipal Corporation', powerUtility: 'APEPDCL', defaultWard: 'Ward 5 · Fort Junction', lat: 18.1067, lng: 83.3956 },
  { name: 'Srikakulam', state: 'Andhra Pradesh', civicBody: 'Srikakulam Municipal Corporation', powerUtility: 'APEPDCL', defaultWard: 'Ward 3 · GT Road', lat: 18.2949, lng: 83.8938 },

  // Arunachal Pradesh
  { name: 'Itanagar', state: 'Arunachal Pradesh', civicBody: 'Itanagar Municipal Corporation (IMC)', powerUtility: 'Department of Power, Arunachal Pradesh', defaultWard: 'Ward 7 · Ganga Market', lat: 27.0844, lng: 93.6053 },
  { name: 'Naharlagun', state: 'Arunachal Pradesh', civicBody: 'Itanagar Municipal Corporation (IMC)', powerUtility: 'Department of Power, Arunachal Pradesh', defaultWard: 'Ward 12 · Barapani', lat: 27.1047, lng: 93.6952 },

  // Assam
  { name: 'Guwahati', state: 'Assam', civicBody: 'Guwahati Municipal Corporation (GMC)', powerUtility: 'APDCL (Assam Power Distribution Company)', defaultWard: 'Ward 19 · GS Road', lat: 26.1445, lng: 91.7362 },
  { name: 'Silchar', state: 'Assam', civicBody: 'Silchar Municipal Corporation (SMC)', powerUtility: 'APDCL Cachar', defaultWard: 'Ward 11 · Ambicapatty', lat: 24.8333, lng: 92.7789 },
  { name: 'Dibrugarh', state: 'Assam', civicBody: 'Dibrugarh Municipal Corporation (DMC)', powerUtility: 'APDCL Dibrugarh', defaultWard: 'Ward 5 · Chowkidinghee', lat: 27.4728, lng: 94.912 },
  { name: 'Jorhat', state: 'Assam', civicBody: 'Jorhat Municipal Board (JMB)', powerUtility: 'APDCL Jorhat', defaultWard: 'Ward 4 · Gar Ali', lat: 26.7509, lng: 94.2037 },
  { name: 'Tezpur', state: 'Assam', civicBody: 'Tezpur Municipal Board', powerUtility: 'APDCL Sonitpur', defaultWard: 'Ward 6 · Main Road', lat: 26.6528, lng: 92.7926 },
  { name: 'Nagaon', state: 'Assam', civicBody: 'Nagaon Municipal Board', powerUtility: 'APDCL Nagaon', defaultWard: 'Ward 9 · Haibargaon', lat: 26.3464, lng: 92.684 },
  { name: 'Tinsukia', state: 'Assam', civicBody: 'Tinsukia Municipal Board', powerUtility: 'APDCL Tinsukia', defaultWard: 'Ward 7 · Thana Chariali', lat: 27.4922, lng: 95.3468 },

  // Bihar
  { name: 'Patna', state: 'Bihar', civicBody: 'Patna Municipal Corporation (PMC)', powerUtility: 'PESU / NBPDCL', defaultWard: 'Ward 22 · Kankarbagh', lat: 25.5941, lng: 85.1376 },
  { name: 'Gaya', state: 'Bihar', civicBody: 'Gaya Municipal Corporation (GMC)', powerUtility: 'SBPDCL', defaultWard: 'Ward 14 · Civil Lines', lat: 24.7914, lng: 85.0002 },
  { name: 'Bhagalpur', state: 'Bihar', civicBody: 'Bhagalpur Municipal Corporation (BMC)', powerUtility: 'SBPDCL', defaultWard: 'Ward 19 · Tilkamanjhi', lat: 25.2425, lng: 86.9842 },
  { name: 'Muzaffarpur', state: 'Bihar', civicBody: 'Muzaffarpur Municipal Corporation (MMC)', powerUtility: 'NBPDCL', defaultWard: 'Ward 16 · Mithanpura', lat: 26.1209, lng: 85.3647 },
  { name: 'Darbhanga', state: 'Bihar', civicBody: 'Darbhanga Municipal Corporation (DMC)', powerUtility: 'NBPDCL', defaultWard: 'Ward 8 · Laheriasarai', lat: 26.1542, lng: 85.8918 },
  { name: 'Purnia', state: 'Bihar', civicBody: 'Purnia Municipal Corporation', powerUtility: 'NBPDCL', defaultWard: 'Ward 10 · Line Bazar', lat: 25.7771, lng: 87.4753 },
  { name: 'Begusarai', state: 'Bihar', civicBody: 'Begusarai Municipal Corporation', powerUtility: 'NBPDCL', defaultWard: 'Ward 14 · Traffic Chowk', lat: 25.4182, lng: 86.1272 },
  { name: 'Arrah', state: 'Bihar', civicBody: 'Arrah Municipal Corporation', powerUtility: 'SBPDCL', defaultWard: 'Ward 9 · Station Road', lat: 25.5541, lng: 84.6634 },

  // Chandigarh (UT)
  { name: 'Chandigarh', state: 'Chandigarh', civicBody: 'Municipal Corporation Chandigarh (MCC)', powerUtility: 'Chandigarh Electricity Department', defaultWard: 'Sector 17 · Central Division', lat: 30.7333, lng: 76.7794 },

  // Chhattisgarh
  { name: 'Raipur', state: 'Chhattisgarh', civicBody: 'Raipur Municipal Corporation (RMC)', powerUtility: 'CSPDCL Raipur', defaultWard: 'Zone 4 · Civil Lines', lat: 21.2514, lng: 81.6296 },
  { name: 'Bhilai', state: 'Chhattisgarh', civicBody: 'Bhilai Municipal Corporation (BMC)', powerUtility: 'CSPDCL Durg-Bhilai', defaultWard: 'Zone 2 · Civic Centre', lat: 21.1938, lng: 81.3509 },
  { name: 'Bilaspur', state: 'Chhattisgarh', civicBody: 'Bilaspur Municipal Corporation (BMC)', powerUtility: 'CSPDCL Bilaspur', defaultWard: 'Zone 3 · Vyapar Vihar', lat: 22.0797, lng: 82.1409 },
  { name: 'Korba', state: 'Chhattisgarh', civicBody: 'Korba Municipal Corporation', powerUtility: 'CSPDCL Korba', defaultWard: 'Ward 12 · Transport Nagar', lat: 22.3595, lng: 82.7501 },
  { name: 'Durg', state: 'Chhattisgarh', civicBody: 'Durg Municipal Corporation', powerUtility: 'CSPDCL Durg', defaultWard: 'Ward 18 · Indira Market', lat: 21.1904, lng: 81.2849 },

  // Dadra & Nagar Haveli and Daman & Diu (UT)
  { name: 'Daman', state: 'Dadra & Nagar Haveli and Daman & Diu', civicBody: 'Daman Municipal Council', powerUtility: 'DNHPDCL / Daman Electricity Dept', defaultWard: 'Nani Daman Ward', lat: 20.3974, lng: 72.8328 },
  { name: 'Silvassa', state: 'Dadra & Nagar Haveli and Daman & Diu', civicBody: 'Silvassa Municipal Council', powerUtility: 'DNHPDCL', defaultWard: 'Ward 4 · Amli', lat: 20.2734, lng: 73.0192 },

  // Goa
  { name: 'Panaji', state: 'Goa', civicBody: 'Corporation of the City of Panaji (CCP)', powerUtility: 'Goa Electricity Department', defaultWard: 'Ward 8 · Miramar', lat: 15.4909, lng: 73.8278 },
  { name: 'Margao', state: 'Goa', civicBody: 'Margao Municipal Council (MMC)', powerUtility: 'Goa Electricity Department', defaultWard: 'Ward 10 · Fatorda', lat: 15.2832, lng: 73.9862 },
  { name: 'Vasco da Gama', state: 'Goa', civicBody: 'Mormugao Municipal Council', powerUtility: 'Goa Electricity Department', defaultWard: 'Ward 6 · Swatantra Path', lat: 15.3982, lng: 73.8113 },

  // Gujarat
  { name: 'Surat', state: 'Gujarat', civicBody: 'Surat Municipal Corporation (SMC)', powerUtility: 'DGVCL / Torrent Power Surat', defaultWard: 'Athwa Zone · Vesu', lat: 21.1702, lng: 72.8311 },
  { name: 'Vadodara', state: 'Gujarat', civicBody: 'Vadodara Municipal Corporation (VMC)', powerUtility: 'MGVCL', defaultWard: 'Ward 7 · Alkapuri', lat: 22.3072, lng: 73.1812 },
  { name: 'Rajkot', state: 'Gujarat', civicBody: 'Rajkot Municipal Corporation (RMC)', powerUtility: 'PGVCL', defaultWard: 'Ward 2 · Kalawad Road', lat: 22.3039, lng: 70.8022 },
  { name: 'Bhavnagar', state: 'Gujarat', civicBody: 'Bhavnagar Municipal Corporation (BMC)', powerUtility: 'PGVCL', defaultWard: 'Ward 5 · Waghawadi Road', lat: 21.7645, lng: 72.1519 },
  { name: 'Jamnagar', state: 'Gujarat', civicBody: 'Jamnagar Municipal Corporation (JMC)', powerUtility: 'PGVCL', defaultWard: 'Ward 6 · Patel Colony', lat: 22.4707, lng: 70.0577 },
  { name: 'Gandhinagar', state: 'Gujarat', civicBody: 'Gandhinagar Municipal Corporation (GMC)', powerUtility: 'UGVCL', defaultWard: 'Sector 21 · Central Zone', lat: 23.2156, lng: 72.6369 },
  { name: 'Junagadh', state: 'Gujarat', civicBody: 'Junagadh Municipal Corporation (JMC)', powerUtility: 'PGVCL', defaultWard: 'Ward 4 · Kalwa Chowk', lat: 21.5222, lng: 70.4579 },
  { name: 'Anand', state: 'Gujarat', civicBody: 'Anand Municipal Corporation', powerUtility: 'MGVCL', defaultWard: 'Vallabh Vidyanagar Zone', lat: 22.5645, lng: 72.9289 },
  { name: 'Navsari', state: 'Gujarat', civicBody: 'Navsari Municipal Corporation', powerUtility: 'DGVCL', defaultWard: 'Ward 3 · Lunsikui', lat: 20.9467, lng: 72.952 },
  { name: 'Bharuch', state: 'Gujarat', civicBody: 'Bharuch Municipality', powerUtility: 'DGVCL', defaultWard: 'Ward 8 · Station Road', lat: 21.7051, lng: 72.9959 },
  { name: 'Vapi', state: 'Gujarat', civicBody: 'Vapi Municipal Corporation', powerUtility: 'DGVCL', defaultWard: 'Chala Ward', lat: 20.3893, lng: 72.9106 },
  { name: 'Mehsana', state: 'Gujarat', civicBody: 'Mehsana Municipality', powerUtility: 'UGVCL', defaultWard: 'Modhera Cross Road Ward', lat: 23.588, lng: 72.3693 },

  // Haryana
  { name: 'Gurugram', state: 'Haryana', civicBody: 'Municipal Corporation of Gurugram (MCG)', powerUtility: 'DHBVN Gurugram', defaultWard: 'Ward 24 · DLF Phase IV', lat: 28.4595, lng: 77.0266 },
  { name: 'Faridabad', state: 'Haryana', civicBody: 'Municipal Corporation Faridabad (MCF)', powerUtility: 'DHBVN Faridabad', defaultWard: 'Ward 15 · Sector 15', lat: 28.4089, lng: 77.3178 },
  { name: 'Panipat', state: 'Haryana', civicBody: 'Municipal Corporation Panipat', powerUtility: 'UHBVN', defaultWard: 'Ward 9 · Model Town', lat: 29.3909, lng: 76.9635 },
  { name: 'Ambala', state: 'Haryana', civicBody: 'Municipal Corporation Ambala', powerUtility: 'UHBVN', defaultWard: 'Ward 7 · Sector 7', lat: 30.3782, lng: 76.7767 },
  { name: 'Karnal', state: 'Haryana', civicBody: 'Municipal Corporation Karnal', powerUtility: 'UHBVN', defaultWard: 'Ward 11 · Sector 12', lat: 29.6857, lng: 76.9905 },
  { name: 'Rohtak', state: 'Haryana', civicBody: 'Municipal Corporation Rohtak', powerUtility: 'UHBVN', defaultWard: 'Ward 14 · Model Town', lat: 28.8955, lng: 76.6066 },
  { name: 'Hisar', state: 'Haryana', civicBody: 'Municipal Corporation Hisar', powerUtility: 'DHBVN', defaultWard: 'Ward 12 · Sector 14', lat: 29.1492, lng: 75.7217 },
  { name: 'Sonipat', state: 'Haryana', civicBody: 'Municipal Corporation Sonipat', powerUtility: 'UHBVN', defaultWard: 'Sector 14 · Main Market', lat: 28.9931, lng: 77.0151 },
  { name: 'Panchkula', state: 'Haryana', civicBody: 'Municipal Corporation Panchkula', powerUtility: 'UHBVN', defaultWard: 'Sector 11 · Civic Zone', lat: 30.6942, lng: 76.8606 },

  // Himachal Pradesh
  { name: 'Shimla', state: 'Himachal Pradesh', civicBody: 'Municipal Corporation Shimla (MCS)', powerUtility: 'HPSEBL Shimla', defaultWard: 'Ward 12 · Mall Road', lat: 31.1048, lng: 77.1734 },
  { name: 'Dharamshala', state: 'Himachal Pradesh', civicBody: 'Municipal Corporation Dharamshala', powerUtility: 'HPSEBL Kangra', defaultWard: 'Ward 5 · Kotwali Bazaar', lat: 32.219, lng: 76.3234 },
  { name: 'Solan', state: 'Himachal Pradesh', civicBody: 'Municipal Corporation Solan', powerUtility: 'HPSEBL Solan', defaultWard: 'Ward 8 · Mall Road', lat: 30.9084, lng: 77.0999 },
  { name: 'Mandi', state: 'Himachal Pradesh', civicBody: 'Municipal Corporation Mandi', powerUtility: 'HPSEBL Mandi', defaultWard: 'Ward 4 · Seri Bazaar', lat: 31.7087, lng: 76.932 },

  // Jammu & Kashmir (UT)
  { name: 'Srinagar', state: 'Jammu & Kashmir', civicBody: 'Srinagar Municipal Corporation (SMC)', powerUtility: 'KPDCL', defaultWard: 'Ward 15 · Lal Chowk', lat: 34.0837, lng: 74.7973 },
  { name: 'Jammu', state: 'Jammu & Kashmir', civicBody: 'Jammu Municipal Corporation (JMC)', powerUtility: 'JPDCL', defaultWard: 'Ward 21 · Gandhi Nagar', lat: 32.7266, lng: 74.857 },

  // Jharkhand
  { name: 'Ranchi', state: 'Jharkhand', civicBody: 'Ranchi Municipal Corporation (RMC)', powerUtility: 'JBVNL Ranchi', defaultWard: 'Ward 18 · Lalpur', lat: 23.3441, lng: 85.3096 },
  { name: 'Jamshedpur', state: 'Jharkhand', civicBody: 'Jamshedpur Notified Area Committee (JNAC)', powerUtility: 'TSUISL (JUSCO) / JBVNL', defaultWard: 'Bistupur Circle', lat: 22.8046, lng: 86.2029 },
  { name: 'Dhanbad', state: 'Jharkhand', civicBody: 'Dhanbad Municipal Corporation (DMC)', powerUtility: 'JBVNL Dhanbad', defaultWard: 'Ward 24 · Bank More', lat: 23.7957, lng: 86.4304 },
  { name: 'Bokaro Steel City', state: 'Jharkhand', civicBody: 'Chas Municipal Corporation / BSL Town', powerUtility: 'JBVNL / BSL Power', defaultWard: 'Sector 4 · City Centre', lat: 23.6693, lng: 86.1511 },
  { name: 'Hazaribagh', state: 'Jharkhand', civicBody: 'Hazaribagh Municipal Corporation', powerUtility: 'JBVNL', defaultWard: 'Ward 10 · Jhanda Chowk', lat: 23.9925, lng: 85.3637 },
  { name: 'Deoghar', state: 'Jharkhand', civicBody: 'Deoghar Municipal Corporation', powerUtility: 'JBVNL', defaultWard: 'Ward 15 · Tower Chowk', lat: 24.4852, lng: 86.6948 },

  // Karnataka
  { name: 'Mysuru', state: 'Karnataka', civicBody: 'Mysuru City Corporation (MCC)', powerUtility: 'CESC Mysuru', defaultWard: 'Ward 23 · VV Mohalla', lat: 12.2958, lng: 76.6394 },
  { name: 'Mangaluru', state: 'Karnataka', civicBody: 'Mangaluru City Corporation (MCC)', powerUtility: 'MESCOM', defaultWard: 'Ward 31 · Kadri', lat: 12.9141, lng: 74.856 },
  { name: 'Hubballi-Dharwad', state: 'Karnataka', civicBody: 'Hubballi-Dharwad Municipal Corporation (HDMC)', powerUtility: 'HESCOM', defaultWard: 'Ward 38 · Vidyanagar', lat: 15.3647, lng: 75.124 },
  { name: 'Belagavi', state: 'Karnataka', civicBody: 'Belagavi City Corporation (BCC)', powerUtility: 'HESCOM', defaultWard: 'Ward 14 · Tilakwadi', lat: 15.8497, lng: 74.4977 },
  { name: 'Kalaburagi', state: 'Karnataka', civicBody: 'Kalaburagi City Corporation', powerUtility: 'GESCOM', defaultWard: 'Ward 10 · Super Market', lat: 17.3297, lng: 76.8343 },
  { name: 'Tumakuru', state: 'Karnataka', civicBody: 'Tumakuru City Corporation', powerUtility: 'BESCOM Tumakuru', defaultWard: 'Ward 16 · BH Road', lat: 13.3379, lng: 77.1173 },
  { name: 'Shivamogga', state: 'Karnataka', civicBody: 'Shivamogga City Corporation', powerUtility: 'MESCOM', defaultWard: 'Ward 12 · Vidyanagar', lat: 13.9299, lng: 75.5681 },
  { name: 'Davangere', state: 'Karnataka', civicBody: 'Davangere City Corporation', powerUtility: 'BESCOM', defaultWard: 'Ward 18 · PJ Extension', lat: 14.4644, lng: 75.9218 },
  { name: 'Ballari', state: 'Karnataka', civicBody: 'Ballari City Corporation', powerUtility: 'GESCOM', defaultWard: 'Ward 9 · Gandhinagar', lat: 15.1394, lng: 76.9214 },
  { name: 'Udupi', state: 'Karnataka', civicBody: 'Udupi City Municipal Council', powerUtility: 'MESCOM', defaultWard: 'Ward 7 · Manipal Road', lat: 13.3409, lng: 74.7421 },
  { name: 'Vijayapura', state: 'Karnataka', civicBody: 'Vijayapura City Corporation', powerUtility: 'HESCOM', defaultWard: 'Ward 11 · Station Road', lat: 16.8302, lng: 75.71 },
  { name: 'Hassan', state: 'Karnataka', civicBody: 'Hassan City Municipal Council', powerUtility: 'CESC Hassan', defaultWard: 'Ward 14 · BM Road', lat: 13.0033, lng: 76.1004 },

  // Kerala
  { name: 'Kochi', state: 'Kerala', civicBody: 'Kochi Municipal Corporation', powerUtility: 'KSEB Ernakulam', defaultWard: 'Division 61 · MG Road', lat: 9.9312, lng: 76.2673 },
  { name: 'Thiruvananthapuram', state: 'Kerala', civicBody: 'Thiruvananthapuram Municipal Corporation', powerUtility: 'KSEB Thiruvananthapuram', defaultWard: 'Ward 28 · Kowdiar', lat: 8.5241, lng: 76.9366 },
  { name: 'Kozhikode', state: 'Kerala', civicBody: 'Kozhikode Municipal Corporation', powerUtility: 'KSEB Kozhikode', defaultWard: 'Ward 37 · Mavoor Road', lat: 11.2588, lng: 75.7804 },
  { name: 'Thrissur', state: 'Kerala', civicBody: 'Thrissur Municipal Corporation', powerUtility: 'KSEB Thrissur', defaultWard: 'Division 12 · Swaraj Round', lat: 10.5276, lng: 76.2144 },
  { name: 'Kollam', state: 'Kerala', civicBody: 'Kollam Municipal Corporation', powerUtility: 'KSEB Kollam', defaultWard: 'Division 18 · Chinnakada', lat: 8.8932, lng: 76.6141 },
  { name: 'Kannur', state: 'Kerala', civicBody: 'Kannur Municipal Corporation', powerUtility: 'KSEB Kannur', defaultWard: 'Division 14 · Fort Road', lat: 11.8745, lng: 75.3704 },
  { name: 'Alappuzha', state: 'Kerala', civicBody: 'Alappuzha Municipality', powerUtility: 'KSEB Alappuzha', defaultWard: 'Ward 9 · Mullakkal', lat: 9.4981, lng: 76.3388 },
  { name: 'Kottayam', state: 'Kerala', civicBody: 'Kottayam Municipality', powerUtility: 'KSEB Kottayam', defaultWard: 'Ward 11 · Baker Junction', lat: 9.5916, lng: 76.5222 },
  { name: 'Palakkad', state: 'Kerala', civicBody: 'Palakkad Municipality', powerUtility: 'KSEB Palakkad', defaultWard: 'Ward 16 · Fort Maidan', lat: 10.7867, lng: 76.6548 },

  // Ladakh & Lakshadweep (UTs)
  { name: 'Leh', state: 'Ladakh', civicBody: 'Municipal Committee Leh', powerUtility: 'LPDD Ladakh', defaultWard: 'Ward 4 · Main Bazaar', lat: 34.1526, lng: 77.5771 },
  { name: 'Kavaratti', state: 'Lakshadweep', civicBody: 'Lakshadweep Administration Public Works', powerUtility: 'Department of Electricity, Lakshadweep', defaultWard: 'Central Island Zone', lat: 10.5669, lng: 72.642 },

  // Madhya Pradesh
  { name: 'Indore', state: 'Madhya Pradesh', civicBody: 'Indore Municipal Corporation (IMC)', powerUtility: 'MPWZ (MP Paschim Kshetra Vidyut Vitaran)', defaultWard: 'Zone 10 · Vijay Nagar', lat: 22.7196, lng: 75.8577 },
  { name: 'Bhopal', state: 'Madhya Pradesh', civicBody: 'Bhopal Municipal Corporation (BMC)', powerUtility: 'MPMKVVCL (Madhya Kshetra)', defaultWard: 'Zone 9 · MP Nagar', lat: 23.2599, lng: 77.4126 },
  { name: 'Jabalpur', state: 'Madhya Pradesh', civicBody: 'Jabalpur Municipal Corporation (JMC)', powerUtility: 'MPPKVVCL (Poorv Kshetra)', defaultWard: 'Ward 16 · Wright Town', lat: 23.1815, lng: 79.9864 },
  { name: 'Gwalior', state: 'Madhya Pradesh', civicBody: 'Gwalior Municipal Corporation (GMC)', powerUtility: 'MPMKVVCL', defaultWard: 'Ward 28 · City Centre', lat: 26.2183, lng: 78.1828 },
  { name: 'Ujjain', state: 'Madhya Pradesh', civicBody: 'Ujjain Municipal Corporation (UMC)', powerUtility: 'MPWZ Ujjain', defaultWard: 'Ward 18 · Freeganj', lat: 23.1765, lng: 75.7885 },
  { name: 'Sagar', state: 'Madhya Pradesh', civicBody: 'Sagar Municipal Corporation', powerUtility: 'MPPKVVCL', defaultWard: 'Civil Lines Ward', lat: 23.8388, lng: 78.7378 },
  { name: 'Rewa', state: 'Madhya Pradesh', civicBody: 'Rewa Municipal Corporation', powerUtility: 'MPPKVVCL', defaultWard: 'Ward 12 · Sirmour Chowk', lat: 24.5362, lng: 81.3037 },
  { name: 'Satna', state: 'Madhya Pradesh', civicBody: 'Satna Municipal Corporation', powerUtility: 'MPPKVVCL', defaultWard: 'Ward 9 · Semariya Chowk', lat: 24.6005, lng: 80.8322 },
  { name: 'Ratlam', state: 'Madhya Pradesh', civicBody: 'Ratlam Municipal Corporation', powerUtility: 'MPWZ', defaultWard: 'Station Road Ward', lat: 23.3315, lng: 75.0367 },
  { name: 'Dewas', state: 'Madhya Pradesh', civicBody: 'Dewas Municipal Corporation', powerUtility: 'MPWZ', defaultWard: 'AB Road Ward', lat: 22.9676, lng: 76.0534 },

  // Maharashtra
  { name: 'Nagpur', state: 'Maharashtra', civicBody: 'Nagpur Municipal Corporation (NMC)', powerUtility: 'MSEDCL Nagpur Urban', defaultWard: 'Dharampeth Zone', lat: 21.1458, lng: 79.0882 },
  { name: 'Nashik', state: 'Maharashtra', civicBody: 'Nashik Municipal Corporation (NMC)', powerUtility: 'MSEDCL Nashik', defaultWard: 'College Road Division', lat: 19.9975, lng: 73.7898 },
  { name: 'Thane', state: 'Maharashtra', civicBody: 'Thane Municipal Corporation (TMC)', powerUtility: 'MSEDCL / Torrent Power', defaultWard: 'Naupada Prabhag', lat: 19.2183, lng: 72.9781 },
  { name: 'Navi Mumbai', state: 'Maharashtra', civicBody: 'Navi Mumbai Municipal Corporation (NMMC)', powerUtility: 'MSEDCL Vashi Circle', defaultWard: 'Vashi Ward · Sector 17', lat: 19.033, lng: 73.0297 },
  { name: 'Kalyan-Dombivli', state: 'Maharashtra', civicBody: 'Kalyan-Dombivli Municipal Corporation (KDMC)', powerUtility: 'MSEDCL Kalyan', defaultWard: 'Phadke Road Ward', lat: 19.2403, lng: 73.1305 },
  { name: 'Vasai-Virar', state: 'Maharashtra', civicBody: 'Vasai-Virar City Municipal Corporation (VVCMC)', powerUtility: 'MSEDCL Vasai', defaultWard: 'Virar West Ward', lat: 19.3919, lng: 72.8397 },
  { name: 'Chhatrapati Sambhajinagar', state: 'Maharashtra', civicBody: 'Chhatrapati Sambhajinagar Municipal Corporation', powerUtility: 'MSEDCL', defaultWard: 'Cidco N-5 Ward', lat: 19.8762, lng: 75.3433 },
  { name: 'Solapur', state: 'Maharashtra', civicBody: 'Solapur Municipal Corporation (SMC)', powerUtility: 'MSEDCL Solapur', defaultWard: 'Zone 3 · Saat Rasta', lat: 17.6599, lng: 75.9064 },
  { name: 'Kolhapur', state: 'Maharashtra', civicBody: 'Kolhapur Municipal Corporation (KMC)', powerUtility: 'MSEDCL Kolhapur', defaultWard: 'Rajarampuri Ward', lat: 16.705, lng: 74.2433 },
  { name: 'Amravati', state: 'Maharashtra', civicBody: 'Amravati Municipal Corporation', powerUtility: 'MSEDCL Amravati', defaultWard: 'Rajapeth Zone', lat: 20.932, lng: 77.7523 },
  { name: 'Nanded', state: 'Maharashtra', civicBody: 'Nanded-Waghala City Municipal Corporation', powerUtility: 'MSEDCL Nanded', defaultWard: 'Vazirabad Ward', lat: 19.1383, lng: 77.321 },
  { name: 'Sangli', state: 'Maharashtra', civicBody: 'Sangli-Miraj-Kupwad Municipal Corporation', powerUtility: 'MSEDCL Sangli', defaultWard: 'Vishrambag Ward', lat: 16.8524, lng: 74.5815 },
  { name: 'Jalgaon', state: 'Maharashtra', civicBody: 'Jalgaon City Municipal Corporation', powerUtility: 'MSEDCL Jalgaon', defaultWard: 'Navi Peth Ward', lat: 21.0077, lng: 75.5626 },
  { name: 'Akola', state: 'Maharashtra', civicBody: 'Akola Municipal Corporation', powerUtility: 'MSEDCL Akola', defaultWard: 'Civil Lines Ward', lat: 20.7002, lng: 77.0082 },
  { name: 'Latur', state: 'Maharashtra', civicBody: 'Latur City Municipal Corporation', powerUtility: 'MSEDCL Latur', defaultWard: 'Gandhi Chowk Ward', lat: 18.4088, lng: 76.5604 },
  { name: 'Ahilyanagar (Ahmednagar)', state: 'Maharashtra', civicBody: 'Ahmednagar Municipal Corporation', powerUtility: 'MSEDCL', defaultWard: 'Savedi Ward', lat: 19.0948, lng: 74.748 },
  { name: 'Satara', state: 'Maharashtra', civicBody: 'Satara Municipal Council', powerUtility: 'MSEDCL Satara', defaultWard: 'Powai Naka Ward', lat: 17.6805, lng: 74.0183 },

  // Manipur, Meghalaya, Mizoram, Nagaland
  { name: 'Imphal', state: 'Manipur', civicBody: 'Imphal Municipal Corporation (IMC)', powerUtility: 'MSPDCL', defaultWard: 'Ward 8 · Thangal Bazaar', lat: 24.817, lng: 93.9368 },
  { name: 'Shillong', state: 'Meghalaya', civicBody: 'Shillong Municipal Board (SMB)', powerUtility: 'MePDCL', defaultWard: 'Ward 5 · Police Bazaar', lat: 25.5788, lng: 91.8933 },
  { name: 'Aizawl', state: 'Mizoram', civicBody: 'Aizawl Municipal Corporation (AMC)', powerUtility: 'Power & Electricity Department, Mizoram', defaultWard: 'Ward 7 · Dawrpui', lat: 23.7271, lng: 92.7176 },
  { name: 'Kohima', state: 'Nagaland', civicBody: 'Kohima Municipal Council (KMC)', powerUtility: 'Department of Power, Nagaland', defaultWard: 'Ward 9 · High School', lat: 25.6751, lng: 94.1086 },
  { name: 'Dimapur', state: 'Nagaland', civicBody: 'Dimapur Municipal Council (DMC)', powerUtility: 'Department of Power, Nagaland', defaultWard: 'Ward 6 · Circular Road', lat: 25.9091, lng: 93.7266 },

  // Odisha
  { name: 'Bhubaneswar', state: 'Odisha', civicBody: 'Bhubaneswar Municipal Corporation (BMC)', powerUtility: 'TPCODL', defaultWard: 'Ward 30 · Saheed Nagar', lat: 20.2961, lng: 85.8245 },
  { name: 'Cuttack', state: 'Odisha', civicBody: 'Cuttack Municipal Corporation (CMC)', powerUtility: 'TPCODL', defaultWard: 'Ward 21 · Badambadi', lat: 20.4625, lng: 85.883 },
  { name: 'Rourkela', state: 'Odisha', civicBody: 'Rourkela Municipal Corporation (RMC)', powerUtility: 'TPWODL', defaultWard: 'Ward 14 · Civil Township', lat: 22.2604, lng: 84.8536 },
  { name: 'Brahmapur', state: 'Odisha', civicBody: 'Berhampur Municipal Corporation (BeMC)', powerUtility: 'TPSODL', defaultWard: 'Ward 19 · Gandhi Nagar', lat: 19.315, lng: 84.7941 },
  { name: 'Sambalpur', state: 'Odisha', civicBody: 'Sambalpur Municipal Corporation', powerUtility: 'TPWODL', defaultWard: 'Ward 12 · Ainthapali', lat: 21.4669, lng: 83.9812 },
  { name: 'Puri', state: 'Odisha', civicBody: 'Puri Municipality', powerUtility: 'TPCODL', defaultWard: 'Ward 11 · Grand Road', lat: 19.8135, lng: 85.8312 },
  { name: 'Balasore', state: 'Odisha', civicBody: 'Balasore Municipality', powerUtility: 'TPNODL', defaultWard: 'Ward 8 · Station Square', lat: 21.4934, lng: 86.9135 },

  // Puducherry & Andaman Nicobar (UTs)
  { name: 'Puducherry', state: 'Puducherry', civicBody: 'Puducherry Municipality', powerUtility: 'Electricity Department, Puducherry', defaultWard: 'White Town · Heritage Zone', lat: 11.9416, lng: 79.8083 },
  { name: 'Sri Vijaya Puram (Port Blair)', state: 'Andaman & Nicobar Islands', civicBody: 'Sri Vijaya Puram Municipal Council', powerUtility: 'Electricity Department, A&N Administration', defaultWard: 'Ward 4 · Aberdeen Bazaar', lat: 11.6234, lng: 92.7265 },

  // Punjab
  { name: 'Ludhiana', state: 'Punjab', civicBody: 'Municipal Corporation Ludhiana (MCL)', powerUtility: 'PSPCL Ludhiana', defaultWard: 'Zone D · Sarabha Nagar', lat: 30.901, lng: 75.8573 },
  { name: 'Amritsar', state: 'Punjab', civicBody: 'Municipal Corporation Amritsar (MCA)', powerUtility: 'PSPCL Amritsar', defaultWard: 'Ward 14 · Ranjit Avenue', lat: 31.634, lng: 74.8723 },
  { name: 'Jalandhar', state: 'Punjab', civicBody: 'Municipal Corporation Jalandhar (MCJ)', powerUtility: 'PSPCL Jalandhar', defaultWard: 'Ward 26 · Model Town', lat: 31.326, lng: 75.5762 },
  { name: 'Patiala', state: 'Punjab', civicBody: 'Municipal Corporation Patiala', powerUtility: 'PSPCL Patiala', defaultWard: 'Ward 19 · Leela Bhawan', lat: 30.3398, lng: 76.3869 },
  { name: 'Mohali', state: 'Punjab', civicBody: 'Municipal Corporation SAS Nagar (Mohali)', powerUtility: 'PSPCL Mohali', defaultWard: 'Phase 7 · Sector 61', lat: 30.7046, lng: 76.7179 },
  { name: 'Bathinda', state: 'Punjab', civicBody: 'Municipal Corporation Bathinda', powerUtility: 'PSPCL Bathinda', defaultWard: 'Ward 18 · Mall Road', lat: 30.211, lng: 74.9455 },
  { name: 'Pathankot', state: 'Punjab', civicBody: 'Municipal Corporation Pathankot', powerUtility: 'PSPCL Pathankot', defaultWard: 'Ward 10 · Dalhousie Road', lat: 32.2643, lng: 75.6421 },
  { name: 'Hoshiarpur', state: 'Punjab', civicBody: 'Municipal Corporation Hoshiarpur', powerUtility: 'PSPCL', defaultWard: 'Ward 12 · Model Town', lat: 31.5143, lng: 75.9115 },

  // Rajasthan
  { name: 'Jaipur', state: 'Rajasthan', civicBody: 'Jaipur Municipal Corporation (JMC)', powerUtility: 'JVVNL Jaipur', defaultWard: 'Civil Lines Zone · C-Scheme', lat: 26.9124, lng: 75.7873 },
  { name: 'Jodhpur', state: 'Rajasthan', civicBody: 'Jodhpur Municipal Corporation', powerUtility: 'JdVVNL Jodhpur', defaultWard: 'Sardarpura Zone', lat: 26.2389, lng: 73.0243 },
  { name: 'Udaipur', state: 'Rajasthan', civicBody: 'Udaipur Municipal Corporation (UMC)', powerUtility: 'AVVNL Udaipur', defaultWard: 'Ward 17 · Fateh Sagar', lat: 24.5854, lng: 73.7125 },
  { name: 'Kota', state: 'Rajasthan', civicBody: 'Kota Municipal Corporation', powerUtility: 'JVVNL / KEDL Kota', defaultWard: 'Talwandi Circle', lat: 25.2138, lng: 75.8648 },
  { name: 'Ajmer', state: 'Rajasthan', civicBody: 'Ajmer Municipal Corporation', powerUtility: 'AVVNL / TPADL Ajmer', defaultWard: 'Ward 22 · Vaishali Nagar', lat: 26.4499, lng: 74.6399 },
  { name: 'Bikaner', state: 'Rajasthan', civicBody: 'Bikaner Municipal Corporation', powerUtility: 'JdVVNL / BKESL Bikaner', defaultWard: 'Ward 14 · Station Road', lat: 28.0229, lng: 73.3119 },
  { name: 'Alwar', state: 'Rajasthan', civicBody: 'Alwar Municipal Corporation', powerUtility: 'JVVNL Alwar', defaultWard: 'Ward 19 · Scheme 2', lat: 27.553, lng: 76.6346 },
  { name: 'Bhilwara', state: 'Rajasthan', civicBody: 'Bhilwara Municipal Corporation', powerUtility: 'AVVNL', defaultWard: 'Shastri Nagar Ward', lat: 25.3407, lng: 74.6313 },
  { name: 'Sikar', state: 'Rajasthan', civicBody: 'Sikar Municipal Council', powerUtility: 'AVVNL', defaultWard: 'Station Road Ward', lat: 27.6094, lng: 75.1398 },
  { name: 'Bharatpur', state: 'Rajasthan', civicBody: 'Bharatpur Municipal Corporation', powerUtility: 'JVVNL', defaultWard: 'Kumher Gate Ward', lat: 27.2152, lng: 77.503 },

  // Sikkim
  { name: 'Gangtok', state: 'Sikkim', civicBody: 'Gangtok Municipal Corporation (GMC)', powerUtility: 'Energy & Power Department, Sikkim', defaultWard: 'MG Marg Ward', lat: 27.3314, lng: 88.6138 },

  // Tamil Nadu
  { name: 'Coimbatore', state: 'Tamil Nadu', civicBody: 'Coimbatore City Municipal Corporation (CCMC)', powerUtility: 'TANGEDCO Coimbatore', defaultWard: 'West Zone · RS Puram', lat: 11.0168, lng: 76.9558 },
  { name: 'Madurai', state: 'Tamil Nadu', civicBody: 'Madurai City Municipal Corporation', powerUtility: 'TANGEDCO Madurai', defaultWard: 'Zone 2 · Anna Nagar', lat: 9.9252, lng: 78.1198 },
  { name: 'Tiruchirappalli', state: 'Tamil Nadu', civicBody: 'Tiruchirappalli City Corporation', powerUtility: 'TANGEDCO Trichy', defaultWard: 'Ward 42 · Thillai Nagar', lat: 10.7905, lng: 78.7047 },
  { name: 'Salem', state: 'Tamil Nadu', civicBody: 'Salem City Municipal Corporation', powerUtility: 'TANGEDCO Salem', defaultWard: 'Hasthampatti Zone', lat: 11.6643, lng: 78.146 },
  { name: 'Tirunelveli', state: 'Tamil Nadu', civicBody: 'Tirunelveli City Municipal Corporation', powerUtility: 'TANGEDCO Tirunelveli', defaultWard: 'Palayamkottai Zone', lat: 8.7139, lng: 77.7567 },
  { name: 'Tiruppur', state: 'Tamil Nadu', civicBody: 'Tiruppur City Municipal Corporation', powerUtility: 'TANGEDCO Tiruppur', defaultWard: 'Kumaran Road Zone', lat: 11.1085, lng: 77.3411 },
  { name: 'Erode', state: 'Tamil Nadu', civicBody: 'Erode City Municipal Corporation', powerUtility: 'TANGEDCO Erode', defaultWard: 'Perundurai Road Zone', lat: 11.341, lng: 77.7172 },
  { name: 'Vellore', state: 'Tamil Nadu', civicBody: 'Vellore City Municipal Corporation', powerUtility: 'TANGEDCO Vellore', defaultWard: 'Zone 3 · Katpadi', lat: 12.9165, lng: 79.1325 },
  { name: 'Thoothukudi', state: 'Tamil Nadu', civicBody: 'Thoothukudi City Municipal Corporation', powerUtility: 'TANGEDCO', defaultWard: 'Palayamkottai Road Zone', lat: 8.7642, lng: 78.1348 },
  { name: 'Thanjavur', state: 'Tamil Nadu', civicBody: 'Thanjavur City Municipal Corporation', powerUtility: 'TANGEDCO', defaultWard: 'Medical College Road Zone', lat: 10.787, lng: 79.1378 },
  { name: 'Hosur', state: 'Tamil Nadu', civicBody: 'Hosur City Municipal Corporation', powerUtility: 'TANGEDCO Hosur', defaultWard: 'Bagalur Road Zone', lat: 12.7409, lng: 77.8253 },
  { name: 'Nagercoil', state: 'Tamil Nadu', civicBody: 'Nagercoil City Municipal Corporation', powerUtility: 'TANGEDCO', defaultWard: 'Vadasery Zone', lat: 8.1833, lng: 77.4119 },

  // Telangana
  { name: 'Warangal', state: 'Telangana', civicBody: 'Greater Warangal Municipal Corporation (GWMC)', powerUtility: 'TGNPDCL', defaultWard: 'Hanamkonda Circle', lat: 17.9689, lng: 79.5941 },
  { name: 'Nizamabad', state: 'Telangana', civicBody: 'Nizamabad Municipal Corporation', powerUtility: 'TGNPDCL', defaultWard: 'Ward 16 · Khaleelwadi', lat: 18.6725, lng: 78.0941 },
  { name: 'Khammam', state: 'Telangana', civicBody: 'Khammam Municipal Corporation', powerUtility: 'TGNPDCL', defaultWard: 'Ward 12 · Wyra Road', lat: 17.2473, lng: 80.1514 },
  { name: 'Karimnagar', state: 'Telangana', civicBody: 'Karimnagar Municipal Corporation', powerUtility: 'TGNPDCL', defaultWard: 'Tower Circle Ward', lat: 18.4386, lng: 79.1288 },
  { name: 'Ramagundam', state: 'Telangana', civicBody: 'Ramagundam Municipal Corporation', powerUtility: 'TGNPDCL', defaultWard: 'Godavarikhani Zone', lat: 18.755, lng: 79.4744 },

  // Tripura
  { name: 'Agartala', state: 'Tripura', civicBody: 'Agartala Municipal Corporation (AMC)', powerUtility: 'TSECL', defaultWard: 'Ward 19 · Krishnanagar', lat: 23.8315, lng: 91.2868 },

  // Uttar Pradesh
  { name: 'Lucknow', state: 'Uttar Pradesh', civicBody: 'Lucknow Municipal Corporation (LMC)', powerUtility: 'LESA / MVVNL', defaultWard: 'Gomti Nagar Zone', lat: 26.8467, lng: 80.9462 },
  { name: 'Noida', state: 'Uttar Pradesh', civicBody: 'New Okhla Industrial Development Authority (NOIDA)', powerUtility: 'PVVNL Noida', defaultWard: 'Sector 18 · Commercial Zone', lat: 28.5355, lng: 77.391 },
  { name: 'Greater Noida', state: 'Uttar Pradesh', civicBody: 'Greater Noida Industrial Development Authority (GNIDA)', powerUtility: 'NPCL Greater Noida', defaultWard: 'Alpha 1 · Pari Chowk', lat: 28.4744, lng: 77.504 },
  { name: 'Ghaziabad', state: 'Uttar Pradesh', civicBody: 'Ghaziabad Nagar Nigam (GNN)', powerUtility: 'PVVNL Ghaziabad', defaultWard: 'Indirapuram Zone', lat: 28.6692, lng: 77.4538 },
  { name: 'Kanpur', state: 'Uttar Pradesh', civicBody: 'Kanpur Nagar Nigam (KNN)', powerUtility: 'KESCo', defaultWard: 'Zone 1 · Civil Lines', lat: 26.4499, lng: 80.3319 },
  { name: 'Varanasi', state: 'Uttar Pradesh', civicBody: 'Varanasi Nagar Nigam (VNN)', powerUtility: 'PuVVNL Varanasi', defaultWard: 'Bhelupur Zone · Lanka', lat: 25.3176, lng: 82.9739 },
  { name: 'Prayagraj', state: 'Uttar Pradesh', civicBody: 'Prayagraj Nagar Nigam (PNN)', powerUtility: 'PuVVNL Prayagraj', defaultWard: 'Civil Lines Ward', lat: 25.4358, lng: 81.8463 },
  { name: 'Agra', state: 'Uttar Pradesh', civicBody: 'Agra Nagar Nigam (ANN)', powerUtility: 'DVVNL / Torrent Power Agra', defaultWard: 'Tajganj Zone', lat: 27.1767, lng: 78.0081 },
  { name: 'Meerut', state: 'Uttar Pradesh', civicBody: 'Meerut Nagar Nigam (MNN)', powerUtility: 'PVVNL Meerut', defaultWard: 'Shastri Nagar Zone', lat: 28.9845, lng: 77.7064 },
  { name: 'Gorakhpur', state: 'Uttar Pradesh', civicBody: 'Gorakhpur Nagar Nigam', powerUtility: 'PuVVNL Gorakhpur', defaultWard: 'Ward 24 · Golghar', lat: 26.7606, lng: 83.3732 },
  { name: 'Bareilly', state: 'Uttar Pradesh', civicBody: 'Bareilly Nagar Nigam', powerUtility: 'MVVNL Bareilly', defaultWard: 'Civil Lines Ward', lat: 28.367, lng: 79.4304 },
  { name: 'Aligarh', state: 'Uttar Pradesh', civicBody: 'Aligarh Nagar Nigam', powerUtility: 'DVVNL Aligarh', defaultWard: 'Civil Lines Zone', lat: 27.8974, lng: 78.088 },
  { name: 'Moradabad', state: 'Uttar Pradesh', civicBody: 'Moradabad Nagar Nigam', powerUtility: 'PVVNL Moradabad', defaultWard: 'Civil Lines Ward', lat: 28.8386, lng: 78.7733 },
  { name: 'Saharanpur', state: 'Uttar Pradesh', civicBody: 'Saharanpur Nagar Nigam', powerUtility: 'PVVNL Saharanpur', defaultWard: 'Delhi Road Ward', lat: 29.968, lng: 77.5552 },
  { name: 'Jhansi', state: 'Uttar Pradesh', civicBody: 'Jhansi Nagar Nigam', powerUtility: 'DVVNL Jhansi', defaultWard: 'Civil Lines Ward', lat: 25.4484, lng: 78.5685 },
  { name: 'Mathura', state: 'Uttar Pradesh', civicBody: 'Mathura-Vrindavan Nagar Nigam', powerUtility: 'DVVNL Mathura', defaultWard: 'Dampier Nagar Ward', lat: 27.4924, lng: 77.6737 },
  { name: 'Ayodhya', state: 'Uttar Pradesh', civicBody: 'Ayodhya Nagar Nigam', powerUtility: 'MVVNL Ayodhya', defaultWard: 'Civil Lines Ward', lat: 26.7922, lng: 82.1998 },

  // Uttarakhand
  { name: 'Dehradun', state: 'Uttarakhand', civicBody: 'Dehradun Municipal Corporation (Nagar Nigam)', powerUtility: 'UPCL Dehradun', defaultWard: 'Ward 19 · Rajpur Road', lat: 30.3165, lng: 78.0322 },
  { name: 'Haridwar', state: 'Uttarakhand', civicBody: 'Haridwar Municipal Corporation', powerUtility: 'UPCL Haridwar', defaultWard: 'Ward 8 · Ranipur More', lat: 29.9457, lng: 78.1642 },
  { name: 'Rishikesh', state: 'Uttarakhand', civicBody: 'Rishikesh Municipal Corporation', powerUtility: 'UPCL Rishikesh', defaultWard: 'Ward 6 · Laxman Jhula Road', lat: 30.0869, lng: 78.2676 },
  { name: 'Haldwani', state: 'Uttarakhand', civicBody: 'Haldwani-Kathgodam Municipal Corporation', powerUtility: 'UPCL Nainital', defaultWard: 'Ward 11 · Nainital Road', lat: 29.2183, lng: 79.513 },
  { name: 'Roorkee', state: 'Uttarakhand', civicBody: 'Roorkee Municipal Corporation', powerUtility: 'UPCL Roorkee', defaultWard: 'Civil Lines Ward', lat: 29.8543, lng: 77.888 },
  { name: 'Rudrapur', state: 'Uttarakhand', civicBody: 'Rudrapur Municipal Corporation', powerUtility: 'UPCL', defaultWard: 'Awas Vikas Ward', lat: 28.9875, lng: 79.4141 },

  // West Bengal
  { name: 'Howrah', state: 'West Bengal', civicBody: 'Howrah Municipal Corporation (HMC)', powerUtility: 'CESC / WBSEDCL', defaultWard: 'Ward 26 · Shibpur', lat: 22.5958, lng: 88.2636 },
  { name: 'Siliguri', state: 'West Bengal', civicBody: 'Siliguri Municipal Corporation (SMC)', powerUtility: 'WBSEDCL Siliguri', defaultWard: 'Ward 12 · Sevoke Road', lat: 26.7271, lng: 88.3953 },
  { name: 'Durgapur', state: 'West Bengal', civicBody: 'Durgapur Municipal Corporation (DMC)', powerUtility: 'WBSEDCL / DPL', defaultWard: 'Ward 22 · City Centre', lat: 23.5204, lng: 87.3119 },
  { name: 'Asansol', state: 'West Bengal', civicBody: 'Asansol Municipal Corporation (AMC)', powerUtility: 'WBSEDCL / IPCL', defaultWard: 'Ward 41 · Burnpur Road', lat: 23.6739, lng: 86.9524 },
  { name: 'Kharagpur', state: 'West Bengal', civicBody: 'Kharagpur Municipality', powerUtility: 'WBSEDCL', defaultWard: 'Ward 14 · Inda', lat: 22.346, lng: 87.232 },
  { name: 'Bardhaman', state: 'West Bengal', civicBody: 'Bardhaman Municipality', powerUtility: 'WBSEDCL', defaultWard: 'Ward 18 · GT Road', lat: 23.2324, lng: 87.8615 },
  { name: 'Haldia', state: 'West Bengal', civicBody: 'Haldia Municipality', powerUtility: 'WBSEDCL', defaultWard: 'Durgachak Ward', lat: 22.0667, lng: 88.0698 },
  { name: 'Malda', state: 'West Bengal', civicBody: 'English Bazar Municipality', powerUtility: 'WBSEDCL', defaultWard: 'Ward 9 · Rathbari', lat: 25.0108, lng: 88.1411 },
];

export const INDIAN_CITIES: string[] = INDIAN_CITY_DIRECTORY.map((c) => c.name);

const CITY_LOOKUP_MAP = new Map<string, IndianCityDirectoryEntry>();
for (const entry of INDIAN_CITY_DIRECTORY) {
  CITY_LOOKUP_MAP.set(entry.name.toLowerCase(), entry);
}

export const CITY_ALIAS_MAP: Record<string, string> = {
  bangalore: 'Bengaluru',
  'bengaluru urban': 'Bengaluru',
  bombay: 'Mumbai',
  'greater mumbai': 'Mumbai',
  mumbai: 'Mumbai',
  delhi: 'Delhi NCR',
  'new delhi': 'Delhi NCR',
  'central delhi': 'Delhi NCR',
  'south delhi': 'Delhi NCR',
  'north delhi': 'Delhi NCR',
  'east delhi': 'Delhi NCR',
  'west delhi': 'Delhi NCR',
  'delhi ncr': 'Delhi NCR',
  calcutta: 'Kolkata',
  madras: 'Chennai',
  poona: 'Pune',
  gurgaon: 'Gurugram',
  trivandrum: 'Thiruvananthapuram',
  cochin: 'Kochi',
  ernakulam: 'Kochi',
  calicut: 'Kozhikode',
  mysore: 'Mysuru',
  mangalore: 'Mangaluru',
  hubli: 'Hubballi-Dharwad',
  hubballi: 'Hubballi-Dharwad',
  dharwad: 'Hubballi-Dharwad',
  belgaum: 'Belagavi',
  gulbarga: 'Kalaburagi',
  tumkur: 'Tumakuru',
  shimoga: 'Shivamogga',
  bellary: 'Ballari',
  bijapur: 'Vijayapura',
  baroda: 'Vadodara',
  benares: 'Varanasi',
  allahabad: 'Prayagraj',
  aurangabad: 'Chhatrapati Sambhajinagar',
  ahmednagar: 'Ahilyanagar (Ahmednagar)',
  ahilyanagar: 'Ahilyanagar (Ahmednagar)',
  pondicherry: 'Puducherry',
  'port blair': 'Sri Vijaya Puram (Port Blair)',
  'sri vijaya puram': 'Sri Vijaya Puram (Port Blair)',
  vizag: 'Visakhapatnam',
  rajahmundry: 'Rajamahendravaram',
  trichy: 'Tiruchirappalli',
  tuticorin: 'Thoothukudi',
  tanjore: 'Thanjavur',
  alleppey: 'Alappuzha',
  quilon: 'Kollam',
  palghat: 'Palakkad',
  berhampur: 'Brahmapur',
  burdwan: 'Bardhaman',
  sasnagar: 'Mohali',
  's.a.s. nagar': 'Mohali',
  'sahibzada ajit singh nagar': 'Mohali',
  bokaro: 'Bokaro Steel City',
};

export function normalizeCityName(rawCity: string): string {
  const cleaned = rawCity.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  const alias = CITY_ALIAS_MAP[lower];
  if (alias) return alias;

  const exact = CITY_LOOKUP_MAP.get(lower);
  if (exact) return exact.name;

  return cleaned;
}

export function getDirectoryEntryForCity(city: string): IndianCityDirectoryEntry | undefined {
  const normalized = normalizeCityName(city);
  if (!normalized) return undefined;
  return CITY_LOOKUP_MAP.get(normalized.toLowerCase());
}

function formatShortCoords(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function getCityInfo(
  city: string,
  fallbackLat?: number,
  fallbackLng?: number
): CityInfo {
  const normalized = normalizeCityName(city) || 'Bengaluru';
  const entry = getDirectoryEntryForCity(normalized);

  if (entry) {
    return {
      civicBody: entry.civicBody,
      powerUtility: entry.powerUtility,
      defaultWard: entry.defaultWard,
      sampleCoords: formatShortCoords(entry.lat, entry.lng),
      lat: entry.lat,
      lng: entry.lng,
      zoom: entry.zoom ?? 12,
      state: entry.state,
    };
  }

  const lat =
    typeof fallbackLat === 'number' && Number.isFinite(fallbackLat) ? fallbackLat : 21.1458;
  const lng =
    typeof fallbackLng === 'number' && Number.isFinite(fallbackLng) ? fallbackLng : 79.0882;

  return {
    civicBody: `${normalized} Municipal Corporation / Urban Local Body`,
    powerUtility: `${normalized} Electricity Distribution Utility`,
    defaultWard: 'Central Municipal Ward',
    sampleCoords: formatShortCoords(lat, lng),
    lat,
    lng,
    zoom: 12,
  };
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Offline fallback: returns the closest known Indian city if coordinates are within maxDistanceKm.
 */
export function findNearestKnownCity(
  lat: number,
  lng: number,
  maxDistanceKm = 120
): IndianCityDirectoryEntry | null {
  let closest: IndianCityDirectoryEntry | null = null;
  let minDistance = Infinity;

  for (const entry of INDIAN_CITY_DIRECTORY) {
    const dist = haversineKm(lat, lng, entry.lat, entry.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = entry;
    }
  }

  if (closest && minDistance <= maxDistanceKm) {
    return closest;
  }
  return null;
}
