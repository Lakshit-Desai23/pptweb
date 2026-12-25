// Sample data for trying the app (made-up names and details)
export const SAMPLE_HEADERS = ['No', 'Full Name', 'Age', 'Village / City', 'Player Category', 'Batting Style', 'Bowling Style', 'Previous Team', 'Photo'];
const rows = [
  ['1', 'Aditya Rathod', '24', 'Ahmedabad', 'Batsman', 'Right-Hand Batsman', 'Not Applicable', 'Riverbank XI'],
  ['2', 'Parth Solanki', '22', 'Nadiad', 'Bowler', 'Left-Hand Batsman', 'Left Arm Medium', 'Nadiad Strikers'],
  ['3', 'Harsh Vardhan Bhupendrasinh Chauhan', '29', 'Vadodara', 'All-Rounder', 'Right-Hand Batsman', 'Right Arm Fast', 'Baroda Blazers'],
  ['4', 'મીત પટેલ', '25', 'આણંદ', 'Wicket Keeper', 'Right-Hand Batsman', 'Not Applicable', 'Anand Hawks'],
  ['5', 'अभिषेक कुमार त्रिपाठी', '27', 'सूरत', 'Bowler', 'Right-Hand Batsman', 'Leg Spin', 'Surat Royals'],
  ['6', 'Dev Shah', '20', 'Mehsana', 'All-Rounder', 'Left-Hand Batsman', 'Off Spin', 'Mehsana Kings'],
  ['7', 'Rohan Desai', '31', 'Bharuch', 'Batsman', 'Right-Hand Batsman', 'Not Applicable', 'Bharuch Titans'],
  ['8', 'યશદીપ જાડેજા', '26', 'રાજકોટ', 'Bowler', 'Left-Hand Batsman', 'Left Arm Orthodox', 'Rajkot Rangers'],
];
export const SAMPLE_RECORDS = rows.map((r) => Object.fromEntries(SAMPLE_HEADERS.map((h, i) => [h, r[i] || ''])));
