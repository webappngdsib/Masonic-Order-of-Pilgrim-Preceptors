# The Masonic Order of Pilgrim Preceptors · Region Hellas

Η [ιστοσελίδα του Region Hellas](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/) παρουσιάζει την ίδρυση της Περιφέρειας και των τεσσάρων Conclaves, δημοσιεύει το ημερολόγιο εκδηλώσεων και παρέχει είσοδο στην ιδιωτική Γραμματεία. Η διάταξη προσαρμόζεται σε κινητά, αναδιπλούμενες οθόνες, tablet και υπολογιστές.

## Τι είναι το Τάγμα

Οι Pilgrim Preceptors είναι ένα τεκτονικό Τάγμα που χρησιμοποιεί στις τελετές του την αφήγηση ενός ταξιδιού για να παρουσιάσει πώς, κατά την παράδοσή του, έφτασε ο Τεκτονισμός από την Ιερουσαλήμ στην Αγγλία. Ο πρώτος βαθμός, του Pilgrim, αφηγείται τη διαδρομή από την Ιερουσαλήμ στη Ρώμη. Ο δεύτερος, του Preceptor, συνεχίζει από τη Ρώμη στην Αγγλία. Ο τρίτος αφορά την εγκατάσταση του επικεφαλής ενός Conclave, δηλαδή μιας τοπικής ομάδας του Τάγματος.

Ο σκοπός της διδασκαλίας του συνοψίζεται στο επίσημο σύνθημα **«Αδελφοσύνη, Ισότητα και Ελευθερία»**. Με απλά λόγια, δίνει έμφαση στους δεσμούς μεταξύ των μελών, στην ίση αξία τους και στον σεβασμό της ελευθερίας του καθενός.

[Επίσημος ιστότοπος της Μεγάλης Συνέλευσης στην Αγγλία](https://pilgrimpreceptors.com/) · [Ιστορία του Τάγματος](https://pilgrimpreceptors.com/history.php)

## Δημόσιες ενότητες

| Ενότητα | Περιεχόμενο και λειτουργίες |
| --- | --- |
| [Αρχική](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/#home) | Σύντομη εισαγωγή στη διδασκαλία του Τάγματος και στις αξίες του. |
| [Λάβαρα](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/#banners) | Επίσημα λάβαρα του Region Hellas και των Conclaves Αθήνας, Πειραιά, Κέρκυρας και Θεσσαλονίκης, με προβολή σε μεγέθυνση. |
| [Ημερολόγιο](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/#calendar) | Επιβεβαιωμένες ημερομηνίες για το 2027 και προσωρινές για το 2028, με προσθήκη εκδηλώσεων στο ημερολόγιο μέσω αρχείων `.ics`. |
| [Γραμματεία](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/#secretariat) | Είσοδος στους Κανονισμούς 2026 και στην Αίτηση Μέλους. |
| [Επίσημος ιστότοπος του Τάγματος](https://pilgrimpreceptors.com/) | Εξωτερικός σύνδεσμος προς τον διεθνή ιστότοπο. |

## Γραμματεία

Το [ιδιωτικό portal της Γραμματείας](https://pilgrim-preceptors-hellas-secretariat.dskiad.chatgpt.site/) (Μέλη, Conclaves, Προσκλήσεις και απαντήσεις, Αλληλογραφία, Έγγραφα, Διαχείριση) φιλοξενείται στο ChatGPT Sites και απαιτεί σύνδεση με εξουσιοδοτημένο λογαριασμό ChatGPT.

Η Γραμματεία φιλοξενείται πλέον σε αυτό το αποθετήριο και απαιτεί κωδικό πρόσβασης. Με μία είσοδο ανοίγουν και οι δύο σελίδες για την ίδια καρτέλα του browser.

| Σελίδα | Περιεχόμενο |
| --- | --- |
| [Κανονισμοί 2026](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/constitution/) | Και οι 46 κανόνες και τα δύο παραρτήματα, με αναζήτηση και ευρετήριο. Το [πρωτότυπο PDF](constitution/constitutions-2026.pdf) παραμένει το επίσημο κείμενο. |
| [Αίτηση Μέλους](https://webappngdsib.github.io/Masonic-Order-of-Pilgrim-Preceptors/application/) | Αίτηση με υπογραφή στην οθόνη, εκτύπωση σε PDF Α4 και ενότητα ADMIN με εξαγωγή σε Excel και Google Sheet. |

### Σύνδεση της Αίτησης με το Google Sheet

1. Ανοίξτε το Google Sheet → **Extensions → Apps Script**.
2. Αντικαταστήστε το `Code.gs` με το [`application/google-apps-script/Code.gs`](application/google-apps-script/Code.gs) και αποθηκεύστε.
3. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone**.
4. Επικολλήστε το URL του web app στο `SHEET_SCRIPT_URL` στην αρχή του script στο `application/index.html`.

## Αρχεία και φιλοξενία

Η δημόσια ιστοσελίδα δημοσιεύεται μέσω GitHub Pages. Το [`index.html`](index.html) περιέχει όλες τις δημόσιες ενότητες. Οι εικόνες των λαβάρων βρίσκονται στον φάκελο [`assets/banners/`](assets/banners/), οι Κανονισμοί στον [`constitution/`](constitution/) και η Αίτηση Μέλους στον [`application/`](application/).
