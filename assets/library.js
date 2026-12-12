
(() => {
 'use strict';
 const shelf=document.getElementById('library');
 const studio=document.body.hasAttribute('data-studio');
 if(!shelf||shelf.dataset.browse==='4')return;
 shelf.dataset.browse='4';
 const photos={"9781399611237":{"ratio":0.1752,"tone":"#ba353e","src":"assets/spines/d922c2aaca3b8984.webp"},"9781399611251":{"ratio":0.1789,"tone":"#0a9bd5","src":"assets/spines/4562e3520b8f1764.webp"},"9781399611275":{"ratio":0.1888,"tone":"#d18536","src":"assets/spines/70f93f231add716c.webp"},"9781399611299":{"ratio":0.1679,"tone":"#9bac42","src":"assets/spines/333cdde8c34e084e.webp"},"9780340960196":{"ratio":0.1765,"tone":"#de9a52","src":"assets/spines/c282918282c0575a.webp"},"9781473655324":{"ratio":0.0944,"tone":"#8d644f","src":"assets/spines/42f95c22bc4c6fdc.webp"},"9781473233782":{"ratio":0.131,"tone":"#877c5b","src":"assets/spines/4249bb4e180f82c2.webp"},"9781473233805":{"ratio":0.1333,"tone":"#e67834","src":"assets/spines/24ec1304d068c1dd.webp"},"9781473233799":{"ratio":0.1599,"tone":"#dc2d3d","src":"assets/spines/a39fe2db4690ac86.webp"},"9781473233812":{"ratio":0.1497,"tone":"#e0af43","src":"assets/spines/95084d30afb80cea.webp"},"9780441172719":{"ratio":0.2449,"tone":"#a15c41","src":"assets/spines/e2ebcfd2cee03690.webp"},"9780586010808":{"ratio":0.0827,"tone":"#cba08f","src":"assets/spines/adb94be08b5f3d1f.webp"},"9780586013557":{"ratio":0.0881,"tone":"#7a7a8e","src":"assets/spines/89bf04dc90206e19.webp"},"9780586017135":{"ratio":0.0881,"tone":"#a5877b","src":"assets/spines/3f415070d0e367ee.webp"},"9780586058398":{"ratio":0.1646,"tone":"#cf8558","src":"assets/spines/8b03293a2a7bc522.webp"},"9780586071106":{"ratio":0.1814,"tone":"#837a77","src":"assets/spines/74935d360ff6b8b7.webp"},"9780586071113":{"ratio":0.176,"tone":"#7b8b81","src":"assets/spines/323fa1055d8b197c.webp"},"9780008279554":{"ratio":0.0673,"tone":"#332b1d","src":"assets/spines/d78237cc9baddd3f.webp"},"9780586025949":{"ratio":0.0627,"tone":"#626d5c","src":"assets/spines/cef2cd76bb84b405.webp"},"9780586057247":{"ratio":0.2176,"tone":"#695f48","src":"assets/spines/d0e2cacd6536f39e.webp"},"9780586008355":{"ratio":0.0603,"tone":"#686384","src":"assets/spines/9b1dc382098b29dd.webp"},"9780586010167":{"ratio":0.069,"tone":"#516288","src":"assets/spines/a3e1c00cf1c0bd64.webp"},"9780586061992":{"ratio":0.1407,"tone":"#814944","src":"assets/spines/a94bc01646208a66.webp"},"9780008277796":{"ratio":0.1299,"tone":"#918059","src":"assets/spines/1733f9baf81b72e1.webp"},"9780006476474":{"ratio":0.1368,"tone":"#d8ac24","src":"assets/spines/b9ca1d65b4054265.webp"},"9780006480167":{"ratio":0.1367,"tone":"#d5a82f","src":"assets/spines/c1c61fddeace16cb.webp"},"9780765370624":{"ratio":0.1111,"tone":"#887566","src":"assets/spines/4f8f850775d5b53b.webp"},"9780765344151":{"ratio":0.171,"tone":"#ac9b82","src":"assets/spines/608abe2c3a71d10a.webp"},"9780812550757":{"ratio":0.1408,"tone":"#9e8783","src":"assets/spines/5ddd615663dae3cf.webp"},"9780812509250":{"ratio":0.1685,"tone":"#774956","src":"assets/spines/a65860448cf2bbc5.webp"},"9780812522396":{"ratio":0.1292,"tone":"#495c69","src":"assets/spines/386fd6c26a04b858.webp"},"9780812575712":{"ratio":0.1592,"tone":"#3e6b8f","src":"assets/spines/1a8bfe37392f4d6e.webp"},"9780812565959":{"ratio":0.1699,"tone":"#d9b394","src":"assets/spines/146e430d2494b9cb.webp"},"9780765340054":{"ratio":0.1334,"tone":"#aa764c","src":"assets/spines/951e8785006460d3.webp"},"9780812571394":{"ratio":0.1319,"tone":"#ac917b","src":"assets/spines/07162d48fa401ea8.webp"},"9780765368669":{"ratio":0.1093,"tone":"#745d75","src":"assets/spines/cf88e286c3e99baa.webp"},"9780765347985":{"ratio":0.074,"tone":"#7d686c","src":"assets/spines/7708e223c13a6bd8.webp"},"9780765398291":{"ratio":0.0622,"tone":"#a3a063","src":"assets/spines/0305c3f8a81bf13e.webp"},"9781529157468":{"ratio":0.1513,"tone":"#504242","src":"assets/spines/3678b4135e1f48fa.webp"},"9781590307281":{"ratio":0.1266,"tone":"#dccac6","src":"assets/spines/6f891d6c66963d01.webp"},"9780140624113":{"ratio":0.1169,"tone":"#b9a67a","src":"assets/spines/92a98b0635ebf344.webp"},"9780141184746":{"ratio":0.0364,"tone":"#a7bbaf","src":"assets/spines/bba40f3243f8e096.webp"},"9780140449136":{"ratio":0.1576,"tone":"#2c2c2b","src":"assets/spines/f18660e655f219e3.webp"},"9781774265215":{"ratio":0.0533,"tone":"#2f4561","src":"assets/spines/e85fc61389e9e5c6.webp"},"9780141442259":{"ratio":0.0479,"tone":"#43372d","src":"assets/spines/646c0717a7f2969d.webp"},"9798692280657":{"ratio":0.0986,"tone":"#c8c5c1","src":"assets/spines/596192a657c7e29f.webp"},"9781407173474":{"ratio":0.1102,"tone":"#36242e","src":"assets/spines/f410ad6523b1756f.webp"},"9780099529125":{"ratio":0.1589,"tone":"#cd5b52","src":"assets/spines/ecebd329ff945da2.webp"},"9780099282877":{"ratio":0.0797,"tone":"#a74540","src":"assets/spines/68e110a693e21baf.webp"},"9780752865744":{"ratio":0.0949,"tone":"#926c66","src":"assets/spines/58c2ea6dc3ea17de.webp"},"9781847496270":{"ratio":0.057,"tone":"#496b64","src":"assets/spines/676c41500e774b5e.webp"},"9781847493774":{"ratio":0.2304,"tone":"#c0655c","src":"assets/spines/3561266319f68a35.webp"},"9781408894620":{"ratio":0.0985,"tone":"#da61a0","src":"assets/spines/7890a58c61c326d8.webp"},"9781408894637":{"ratio":0.1097,"tone":"#11a3aa","src":"assets/spines/8947500241a357ee.webp"},"9781408894644":{"ratio":0.1379,"tone":"#a696b4","src":"assets/spines/7a6a27df3ad19cb0.webp"},"9781408894651":{"ratio":0.1865,"tone":"#f15631","src":"assets/spines/f181131f1d0ab08e.webp"},"9781408894750":{"ratio":0.2344,"tone":"#f7d22e","src":"assets/spines/852f5f8e641b2838.webp"},"9781408894767":{"ratio":0.1527,"tone":"#4fa4d8","src":"assets/spines/521d1e59e085c4cd.webp"},"9781408894743":{"ratio":0.1837,"tone":"#f49e2e","src":"assets/spines/9818db2ce3aef194.webp"},"9780751565362":{"ratio":0.1096,"tone":"#444034","src":"assets/spines/e431ef8df66d432e.webp"},"9780008376116":{"ratio":0.1308,"tone":"#b1ab87","src":"assets/spines/319be437a82433e1.webp"},"9780008376123":{"ratio":0.1808,"tone":"#8f7961","src":"assets/spines/b940be5457792b90.webp"},"9780008376130":{"ratio":0.15,"tone":"#78776f","src":"assets/spines/b2b613ec3c28a88f.webp"},"9780008376147":{"ratio":0.184,"tone":"#a9a993","src":"assets/spines/142544863982c9c2.webp"},"9780143303831":{"ratio":0.0707,"tone":"#9d746d","src":"assets/spines/3ca19db2d806adb8.webp"},"9780143303848":{"ratio":0.0741,"tone":"#858995","src":"assets/spines/9acb6260befb1e7a.webp"},"9780143304555":{"ratio":0.0752,"tone":"#97977f","src":"assets/spines/127ba6eeaf096f99.webp"},"9780143304951":{"ratio":0.0758,"tone":"#d1a651","src":"assets/spines/28000ced6c30b9ad.webp"},"9780143304999":{"ratio":0.0762,"tone":"#9b898e","src":"assets/spines/cf62df0fc3a9d8ce.webp"},"9780143306641":{"ratio":0.0715,"tone":"#8599a8","src":"assets/spines/34a03a402068ea45.webp"},"9780143307334":{"ratio":0.0717,"tone":"#907c74","src":"assets/spines/e4c83f3e8827eae7.webp"},"9780143308089":{"ratio":0.0735,"tone":"#a8a87d","src":"assets/spines/7a887561020c1ca8.webp"},"9780143308591":{"ratio":0.0724,"tone":"#d0733d","src":"assets/spines/a0fbafd85ed78ee9.webp"},"9780143309000":{"ratio":0.068,"tone":"#746c5a","src":"assets/spines/d815285518cb34b8.webp"},"9780753715321":{"ratio":0.1329,"tone":"#b09387","src":"assets/spines/db2516be4021317a.webp"},"9780521657976":{"ratio":0.068,"tone":"#e7d1a4","src":"assets/spines/17a7e970f13e9f8a.webp"},"9781949460865":{"ratio":0.1482,"tone":"#565051","src":"assets/spines/37c574a9853c897e.webp"},"The Shadow of Altaris":{"ratio":0.0974,"tone":"#453e39","src":"assets/spines/0b14d171686961e0.webp"}}, fixture=[{"id":"local-9781399611237","isbn":"9781399611237","title":"The Collected Stories of Philip K. Dick, Volume 1","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":512},{"id":"local-9781399611251","isbn":"9781399611251","title":"The Collected Stories of Philip K. Dick, Volume 2","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":512},{"id":"local-9781399611275","isbn":"9781399611275","title":"The Collected Stories of Philip K. Dick, Volume 3","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":512},{"id":"local-9781399611299","isbn":"9781399611299","title":"The Collected Stories of Philip K. Dick, Volume 4","author":"Philip K. Dick","publisher":"Gollancz","year":2023,"pages":512},{"id":"local-9780340960196","isbn":"9780340960196","title":"Dune","author":"Frank Herbert","publisher":"Hodder & Stoughton","year":2015,"pages":592},{"id":"local-9781473655324","isbn":"9781473655324","title":"Dune Messiah","author":"Frank Herbert","publisher":"Hodder & Stoughton","year":2017,"pages":304},{"id":"local-9781473233782","isbn":"9781473233782","title":"Children of Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":null},{"id":"local-9781473233805","isbn":"9781473233805","title":"God Emperor of Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":null},{"id":"local-9781473233799","isbn":"9781473233799","title":"Heretics of Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":null},{"id":"local-9781473233812","isbn":"9781473233812","title":"Chapterhouse: Dune","author":"Frank Herbert","publisher":"Gollancz","year":2021,"pages":480},{"id":"local-9780441172719","isbn":"9780441172719","title":"Dune","author":"Frank Herbert","publisher":"Ace","year":null,"pages":null},{"id":"local-9780586010808","isbn":"9780586010808","title":"Foundation","author":"Isaac Asimov","publisher":"Granada","year":null,"pages":null},{"id":"local-9780586013557","isbn":"9780586013557","title":"Foundation and Empire","author":"Isaac Asimov","publisher":"Granada","year":null,"pages":null},{"id":"local-9780586017135","isbn":"9780586017135","title":"Second Foundation","author":"Isaac Asimov","publisher":"Granada","year":null,"pages":null},{"id":"local-9780586058398","isbn":"9780586058398","title":"Foundation's Edge","author":"Isaac Asimov","publisher":"Granada","year":null,"pages":null},{"id":"local-9780586071106","isbn":"9780586071106","title":"Foundation and Earth","author":"Isaac Asimov","publisher":"Grafton","year":null,"pages":null},{"id":"local-9780586071113","isbn":"9780586071113","title":"Prelude to Foundation","author":"Isaac Asimov","publisher":"Grafton","year":null,"pages":null},{"id":"local-9780008279554","isbn":"9780008279554","title":"I, Robot","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"local-9780586025949","isbn":"9780586025949","title":"The Rest of the Robots","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"local-9780586057247","isbn":"9780586057247","title":"The Complete Robot","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"local-9780586008355","isbn":"9780586008355","title":"The Caves of Steel","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"local-9780586010167","isbn":"9780586010167","title":"The Naked Sun","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"local-9780586061992","isbn":"9780586061992","title":"The Robots of Dawn","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"local-9780008277796","isbn":"9780008277796","title":"Robots and Empire","author":"Isaac Asimov","publisher":"HarperVoyager","year":null,"pages":null},{"id":"683e70c8-1c13-451f-b3b7-92e62f885ebc","title":"The Complete Stories, Volume 1","author":"Isaac Asimov","publisher":"HarperCollins","year":1994,"pages":612,"isbn":"9780006476474","revision":1,"hasCover":0,"hasSpine":0,"cover":"https://covers.openlibrary.org/b/isbn/9780006476474-M.jpg?default=false"},{"id":"e85cf0a2-47a6-43e6-b5aa-d8f9b872ffec:0","title":"Ender's Game","author":"Orson Scott Card","publisher":"Tor","isbn":"9780765370624","revision":1,"cover":"https://covers.openlibrary.org/b/isbn/9780765370624-M.jpg?default=false","setTitle":"Ender's Game Boxed Set II: Ender's Game, Ender in Exile, Speaker for the Dead","setYear":2013},{"id":"27f22ee3-b9ca-4656-94d5-56a312d825c2:0","title":"Ender's Game","author":"Orson Scott Card","publisher":"Tor","isbn":"9780765370624","revision":2,"cover":"https://covers.openlibrary.org/b/isbn/9780765370624-M.jpg?default=false","setTitle":"Ender's Game Boxed Set I: Ender's Game, Ender's Shadow, Shadow of the Hegemon","setYear":2013},{"id":"e85cf0a2-47a6-43e6-b5aa-d8f9b872ffec:1","title":"Ender in Exile","author":"Orson Scott Card","publisher":"Tor","isbn":"9780765344151","revision":1,"cover":"https://covers.openlibrary.org/b/isbn/9780765344151-M.jpg?default=false","setTitle":"Ender's Game Boxed Set II: Ender's Game, Ender in Exile, Speaker for the Dead","setYear":2013},{"id":"e85cf0a2-47a6-43e6-b5aa-d8f9b872ffec:2","title":"Speaker for the Dead","author":"Orson Scott Card","publisher":"Tor","isbn":"9780812550757","revision":1,"cover":"https://covers.openlibrary.org/b/isbn/9780812550757-M.jpg?default=false","setTitle":"Ender's Game Boxed Set II: Ender's Game, Ender in Exile, Speaker for the Dead","setYear":2013},{"id":"27f22ee3-b9ca-4656-94d5-56a312d825c2:1","title":"Ender's Shadow","author":"Orson Scott Card","publisher":"Tor","isbn":"9780812575712","revision":2,"cover":"https://covers.openlibrary.org/b/isbn/9780812575712-M.jpg?default=false","setTitle":"Ender's Game Boxed Set I: Ender's Game, Ender's Shadow, Shadow of the Hegemon","setYear":2013},{"id":"27f22ee3-b9ca-4656-94d5-56a312d825c2:2","title":"Shadow of the Hegemon","author":"Orson Scott Card","publisher":"Tor","isbn":"9780812565959","revision":2,"cover":"https://covers.openlibrary.org/b/isbn/9780812565959-M.jpg?default=false","setTitle":"Ender's Game Boxed Set I: Ender's Game, Ender's Shadow, Shadow of the Hegemon","setYear":2013},{"id":"local-9780765340054","isbn":"9780765340054","title":"Shadow Puppets","author":"Orson Scott Card","publisher":"Tor","year":null,"pages":null},{"id":"local-9780765347985","isbn":"9780765347985","title":"First Meetings in Ender's Universe","author":"Orson Scott Card","publisher":"Tor","year":null,"pages":null},{"id":"local-9780765398291","isbn":"9780765398291","title":"A War of Gifts","author":"Orson Scott Card","publisher":"Tor","year":null,"pages":null},{"id":"local-9781529157468","isbn":"9781529157468","title":"Project Hail Mary","author":"Andy Weir","publisher":"Penguin Random House","year":2022,"pages":null},{"id":"local-9781590307281","isbn":"9781590307281","title":"The Art of War","author":"Sun Tzu","publisher":"Shambhala","year":2009,"pages":320},{"id":"local-9780140624113","isbn":"9780140624113","title":"Madame Bovary","author":"Gustave Flaubert","publisher":"Penguin","year":null,"pages":352},{"id":"local-9780141184746","isbn":"9780141184746","title":"One Day in the Life of Ivan Denisovich","author":"Aleksandr Solzhenitsyn","publisher":"Penguin","year":null,"pages":144},{"id":"local-9780140449136","isbn":"9780140449136","title":"Crime and Punishment","author":"Fyodor Dostoyevsky","publisher":"Penguin","year":null,"pages":null},{"id":"local-9781774265215","isbn":"9781774265215","title":"The Great Gatsby","author":"F. Scott Fitzgerald","publisher":"East India Publishing Company","year":2022,"pages":179},{"id":"local-9780141442259","isbn":"9780141442259","title":"The Prince","author":"Niccolò Machiavelli","publisher":"Penguin","year":2011,"pages":176},{"id":"local-9798692280657","isbn":"9798692280657","title":"Pride and Prejudice","author":"Jane Austen","publisher":"Independently published","year":2020,"pages":null},{"id":"local-9781407173474","isbn":"9781407173474","title":"The Lines We Cross","author":"Randa Abdel-Fattah","publisher":"Scholastic","year":2017,"pages":null},{"id":"local-9780099529125","isbn":"9780099529125","title":"Catch-22","author":"Joseph Heller","publisher":"Vintage","year":null,"pages":null},{"id":"local-9780099282877","isbn":"9780099282877","title":"The Talented Mr Ripley","author":"Patricia Highsmith","publisher":"Vintage","year":null,"pages":272},{"id":"local-9780752865744","isbn":"9780752865744","title":"Darkly Dreaming Dexter","author":"Jeff Lindsay","publisher":"Orion","year":null,"pages":null},{"id":"local-9781847496270","isbn":"9781847496270","title":"The Time Machine","author":"H. G. Wells","publisher":"Alma Classics","year":null,"pages":null},{"id":"local-9781847493774","isbn":"9781847493774","title":"Don Quixote","author":"Miguel de Cervantes","publisher":"Alma Classics","year":null,"pages":null},{"id":"local-9781408894620","isbn":"9781408894620","title":"Harry Potter and the Philosopher's Stone","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9781408894637","isbn":"9781408894637","title":"Harry Potter and the Chamber of Secrets","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9781408894644","isbn":"9781408894644","title":"Harry Potter and the Prisoner of Azkaban","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9781408894651","isbn":"9781408894651","title":"Harry Potter and the Goblet of Fire","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9781408894750","isbn":"9781408894750","title":"Harry Potter and the Order of the Phoenix","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9781408894767","isbn":"9781408894767","title":"Harry Potter and the Half-Blood Prince","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9781408894743","isbn":"9781408894743","title":"Harry Potter and the Deathly Hallows","author":"J. K. Rowling","publisher":"Bloomsbury","year":2018,"pages":null,"setTitle":"Harry Potter Boxed Set: The Complete Collection (Adult Paperback)","setISBN":"9781408898659"},{"id":"local-9780008376116","isbn":"9780008376116","title":"The Hobbit","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109"},{"id":"local-9780008376123","isbn":"9780008376123","title":"The Fellowship of the Ring","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109"},{"id":"local-9780008376130","isbn":"9780008376130","title":"The Two Towers","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109"},{"id":"local-9780008376147","isbn":"9780008376147","title":"The Return of the King","author":"J. R. R. Tolkien","publisher":"HarperCollins","year":2020,"pages":null,"setTitle":"The Hobbit and The Lord of the Rings Illustrated Boxed Set","setISBN":"9780008376109"},{"id":"local-9780143303831","isbn":"9780143303831","title":"Diary of a Wimpy Kid","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143303848","isbn":"9780143303848","title":"Diary of a Wimpy Kid: Rodrick Rules","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143304555","isbn":"9780143304555","title":"Diary of a Wimpy Kid: The Last Straw","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143304951","isbn":"9780143304951","title":"Diary of a Wimpy Kid: Dog Days","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143304999","isbn":"9780143304999","title":"Diary of a Wimpy Kid: The Ugly Truth","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143306641","isbn":"9780143306641","title":"Diary of a Wimpy Kid: Cabin Fever","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143307334","isbn":"9780143307334","title":"Diary of a Wimpy Kid: The Third Wheel","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143308089","isbn":"9780143308089","title":"Diary of a Wimpy Kid: Hard Luck","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143308591","isbn":"9780143308591","title":"Diary of a Wimpy Kid: The Long Haul","author":"Jeff Kinney","publisher":"Penguin Viking","year":null,"pages":null,"setTitle":"Diary of a Wimpy Kid Boxed Set (Books 1–9)","setISBN":"9780143797555"},{"id":"local-9780143309000","isbn":"9780143309000","title":"Diary of a Wimpy Kid: Old School","author":"Jeff Kinney","publisher":"Puffin","year":null,"pages":null}], series={"9781399611237":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 1","author":"Philip K. Dick","pos":1,"h":0.978,"label":"Volume 1"},"9781399611251":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 2","author":"Philip K. Dick","pos":2,"h":0.978,"label":"Volume 2"},"9781399611275":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 3","author":"Philip K. Dick","pos":3,"h":0.978,"label":"Volume 3"},"9781399611299":{"name":"The Collected Stories","title":"The Collected Stories of Philip K. Dick, Volume 4","author":"Philip K. Dick","pos":4,"h":0.978,"label":"Volume 4"},"9780340960196":{"name":"Dune","title":"Dune","author":"Frank Herbert","pos":1,"h":0.989},"9781473655324":{"name":"Dune","title":"Dune Messiah","author":"Frank Herbert","pos":2,"h":0.989},"9781473233782":{"name":"Dune","title":"Children of Dune","author":"Frank Herbert","pos":3,"h":0.989},"9781473233805":{"name":"Dune","title":"God Emperor of Dune","author":"Frank Herbert","pos":4,"h":0.989},"9781473233799":{"name":"Dune","title":"Heretics of Dune","author":"Frank Herbert","pos":5,"h":0.989},"9781473233812":{"name":"Dune","title":"Chapterhouse: Dune","author":"Frank Herbert","pos":6,"h":0.989},"9780441172719":{"name":"Dune","title":"Dune","author":"Frank Herbert","pos":1,"h":0.902},"9780586010808":{"name":"Foundation","title":"Foundation","author":"Isaac Asimov","pos":1,"h":0.95,"label":"Book 1"},"9780586013557":{"name":"Foundation","title":"Foundation and Empire","author":"Isaac Asimov","pos":2,"h":0.95,"label":"Book 2"},"9780586017135":{"name":"Foundation","title":"Second Foundation","author":"Isaac Asimov","pos":3,"h":0.95,"label":"Book 3"},"9780586058398":{"name":"Foundation","title":"Foundation's Edge","author":"Isaac Asimov","pos":4,"h":0.95,"label":"Book 4"},"9780586071106":{"name":"Foundation","title":"Foundation and Earth","author":"Isaac Asimov","pos":5,"h":0.95,"label":"Book 5"},"9780586071113":{"name":"Foundation","title":"Prelude to Foundation","author":"Isaac Asimov","pos":6,"h":0.95,"label":"Prequel"},"9780008279554":{"name":"Robot stories","title":"I, Robot","author":"Isaac Asimov","pos":1,"h":0.935,"label":"Collection"},"9780586025949":{"name":"Robot stories","title":"The Rest of the Robots","author":"Isaac Asimov","pos":2,"h":0.935,"label":"Collection"},"9780586057247":{"name":"Robot stories","title":"The Complete Robot","author":"Isaac Asimov","pos":3,"h":0.935,"label":"Collection"},"9780586008355":{"name":"Robot novels","title":"The Caves of Steel","author":"Isaac Asimov","pos":1,"h":0.934},"9780586010167":{"name":"Robot novels","title":"The Naked Sun","author":"Isaac Asimov","pos":2,"h":0.934},"9780586061992":{"name":"Robot novels","title":"The Robots of Dawn","author":"Isaac Asimov","pos":3,"h":0.934},"9780008277796":{"name":"Robot novels","title":"Robots and Empire","author":"Isaac Asimov","pos":4,"h":0.934},"9780006476474":{"name":"The Complete Stories","title":"The Complete Stories, Volume 1","author":"Isaac Asimov","pos":1,"h":0.953,"label":"Volume 1"},"9780006480167":{"name":"The Complete Stories","title":"The Complete Stories, Volume 2","author":"Isaac Asimov","pos":2,"h":0.953,"label":"Volume 2"},"9780765370624":{"name":"Ender's Saga","title":"Ender's Game","author":"Orson Scott Card","pos":1,"h":0.883,"label":"Book 1"},"9780812550757":{"name":"Ender's Saga","title":"Speaker for the Dead","author":"Orson Scott Card","pos":2,"h":0.883,"label":"Book 2"},"9780812509250":{"name":"Ender's Saga","title":"Xenocide","author":"Orson Scott Card","pos":3,"h":0.883,"label":"Book 3"},"9780812522396":{"name":"Ender's Saga","title":"Children of the Mind","author":"Orson Scott Card","pos":4,"h":0.883,"label":"Book 4"},"9780765344151":{"name":"Ender's Saga","title":"Ender in Exile","author":"Orson Scott Card","pos":5,"h":0.883,"label":"Companion novel"},"9780812575712":{"name":"Shadow Saga","title":"Ender's Shadow","author":"Orson Scott Card","pos":1,"h":0.883},"9780812565959":{"name":"Shadow Saga","title":"Shadow of the Hegemon","author":"Orson Scott Card","pos":2,"h":0.883},"9780765340054":{"name":"Shadow Saga","title":"Shadow Puppets","author":"Orson Scott Card","pos":3,"h":0.883},"9780812571394":{"name":"Shadow Saga","title":"Shadow of the Giant","author":"Orson Scott Card","pos":4,"h":0.883},"9780765368669":{"name":"Shadow Saga","title":"Shadows in Flight","author":"Orson Scott Card","pos":5,"h":0.883},"9780765347985":{"name":"Ender's Universe","title":"First Meetings in Ender's Universe","author":"Orson Scott Card","pos":1,"h":0.883,"label":"Stories"},"9780765398291":{"name":"Ender's Universe","title":"A War of Gifts","author":"Orson Scott Card","pos":2,"h":0.883,"label":"Novella"},"9781408894620":{"name":"Harry Potter","title":"Harry Potter and the Philosopher's Stone","author":"J. K. Rowling","pos":1,"h":0.987,"label":"Book 1"},"9781408894637":{"name":"Harry Potter","title":"Harry Potter and the Chamber of Secrets","author":"J. K. Rowling","pos":2,"h":0.987,"label":"Book 2"},"9781408894644":{"name":"Harry Potter","title":"Harry Potter and the Prisoner of Azkaban","author":"J. K. Rowling","pos":3,"h":0.987,"label":"Book 3"},"9781408894651":{"name":"Harry Potter","title":"Harry Potter and the Goblet of Fire","author":"J. K. Rowling","pos":4,"h":0.987,"label":"Book 4"},"9781408894750":{"name":"Harry Potter","title":"Harry Potter and the Order of the Phoenix","author":"J. K. Rowling","pos":5,"h":0.987,"label":"Book 5"},"9781408894767":{"name":"Harry Potter","title":"Harry Potter and the Half-Blood Prince","author":"J. K. Rowling","pos":6,"h":0.987,"label":"Book 6"},"9781408894743":{"name":"Harry Potter","title":"Harry Potter and the Deathly Hallows","author":"J. K. Rowling","pos":7,"h":0.987,"label":"Book 7"},"9780751565362":{"name":"Harry Potter","title":"Harry Potter and the Cursed Child","author":"J. K. Rowling, John Tiffany and Jack Thorne","pos":8,"h":0.987,"label":"Playscript"},"9780008376116":{"name":"Middle-earth","title":"The Hobbit","author":"J. R. R. Tolkien","pos":1,"h":1.01,"label":"The Hobbit"},"9780008376123":{"name":"Middle-earth","title":"The Fellowship of the Ring","author":"J. R. R. Tolkien","pos":2,"h":1.01,"label":"The Lord of the Rings I"},"9780008376130":{"name":"Middle-earth","title":"The Two Towers","author":"J. R. R. Tolkien","pos":3,"h":1.01,"label":"The Lord of the Rings II"},"9780008376147":{"name":"Middle-earth","title":"The Return of the King","author":"J. R. R. Tolkien","pos":4,"h":1.01,"label":"The Lord of the Rings III"},"9780143303831":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid","author":"Jeff Kinney","pos":1,"h":0.922},"9780143303848":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Rodrick Rules","author":"Jeff Kinney","pos":2,"h":0.922},"9780143304555":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Last Straw","author":"Jeff Kinney","pos":3,"h":0.922},"9780143304951":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Dog Days","author":"Jeff Kinney","pos":4,"h":0.922},"9780143304999":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Ugly Truth","author":"Jeff Kinney","pos":5,"h":0.922},"9780143306641":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Cabin Fever","author":"Jeff Kinney","pos":6,"h":0.922},"9780143307334":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Third Wheel","author":"Jeff Kinney","pos":7,"h":0.922},"9780143308089":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Hard Luck","author":"Jeff Kinney","pos":8,"h":0.922},"9780143308591":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: The Long Haul","author":"Jeff Kinney","pos":9,"h":0.922},"9780143309000":{"name":"Diary of a Wimpy Kid","title":"Diary of a Wimpy Kid: Old School","author":"Jeff Kinney","pos":10,"h":0.922}}, icons={"search":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.6\" cy=\"10.6\" r=\"6.8\"/><path d=\"m16 16 5 5\"/><\/svg>","list":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3\"/><\/svg>","books":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 4v16M7 4v16M11 5v15M15 5l5 14\"/><\/svg>","left":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 5-7 7 7 7\"/><\/svg>","right":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m9 5 7 7-7 7\"/><\/svg>","close":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 5l14 14M19 5 5 19\"/><\/svg>","copy":"<svg class=\"dx-icon\" aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"8\" y=\"8\" width=\"12\" height=\"13\" rx=\"2\"/><path d=\"M15 5V3H4v12h1\"/><\/svg>"};

 
 const $=s=>shelf.querySelector('.dx-'+s);
 const rail=$('rail'), index=$('list'), dialog=$('dialog'), search=$('search').querySelector('input');
 const endpoint=new URL('/api/library',studio?location.origin:document.querySelector('meta[name="orbit-service"]').content).href;
 const cacheKey='dyslexus:shelf:v2:'+endpoint;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className='dx-'+cls;if(text)a.textContent=text;return a};
 const isbn10=n=>{
  if(!/^978\d{10}$/.test(n))return '';
  const stem=n.slice(3,12),check=(11-[...stem].reduce((sum,d,i)=>sum+d*(10-i),0)%11)%11;
  return stem+(check===10?'X':check);
 };
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const short=s=>norm(s).replace(/^(the|an|a) /,'');
 const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'}),compare=collator.compare;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
 const url=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
 const link=(to,text)=>{const a=el('a','',text+' ↗');a.href=to;a.target='_blank';a.rel='noopener noreferrer';return a};
 const byTitle=new Map(Object.values(series).map(s=>[norm(s.title)+'|'+norm(s.author),s]));
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   observer.unobserve(target);target.loadPhoto();delete target.loadPhoto;
  }
 },{root:rail,rootMargin:'0px 55%'});
 const filter=document.querySelector('#readingFilter');
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('dx:'+k))??d}catch{return d}};
 function save(k,v){
  try{localStorage.setItem('dx:'+k,JSON.stringify(v))}
  catch{if(k!=='pos')alert('Storage unavailable. Changes will last for this visit only.')}
 }
 const sort=$('sort'),facet=$('facet');
 const key=b=>b.id;
 function matches(b){
  const value=filter.value;
  const [field,match]=facet.value?JSON.parse(facet.value):[];
  return (!field||String(b[field])===match)&&(!value||(value==='Favourites'?b.favourite:(b.reading?.status||'Unrecorded')===value));
 }
 function mark(btn,b){
  btn.dataset.read=b.reading?.status||'';
  if(b.reading)btn.setAttribute('aria-description',b.reading.status);
 }
 function report(){if(!$('report').hidden)window.shelfStats($('report'),all,el)}
 for(const [toggle,target] of [['stats','report'],['filter','options']]) $(toggle).onclick=()=>{
  const panel=$(target);panel.hidden=!panel.hidden;
  if(target==='options'&&panel.hidden){$('report').hidden=true;$('stats').setAttribute('aria-expanded','false')}
  $(toggle).setAttribute('aria-expanded',String(!panel.hidden));report();
 };
 $('surprise').onclick=()=>{if(books.length)open(Math.floor(Math.random()*books.length))};
 function filterBy(field,value){
  dialog.close();filter.value=search.value='';facet.value=JSON.stringify([field,value]);
  if($('options').hidden)$('filter').click();search.oninput();
 }
 function anchor(){
  if(!books.length||!rail.clientWidth)return null;
  const x=rail.getBoundingClientRect().left;
  const btn=[...rail.children].find(node=>node.getBoundingClientRect().right>x+1);
  return btn?{id:btn.dataset.book,offset:btn.getBoundingClientRect().left-x}:null;
 }
 function restoreAt(pos){
  if(typeof pos==='number')rail.scrollLeft=pos;
  else if(pos&&cache.get(pos.id)?.parentNode===rail)rail.scrollLeft+=cache.get(pos.id).getBoundingClientRect().left-rail.getBoundingClientRect().left-pos.offset;
 }
 const track=rail.nextElementSibling;
 track.onpointerdown=e=>{
  track.setPointerCapture(e.pointerId);
  const fraction=rail.clientWidth/rail.scrollWidth,rect=track.getBoundingClientRect();
  const grip=e.target===track.firstChild?(e.clientX-e.target.getBoundingClientRect().left)/rect.width:fraction/2;
  const move=e=>rail.scrollLeft=rail.scrollWidth*((e.clientX-rect.left)/rect.width-grip);
  track.onpointermove=move;track.onlostpointercapture=()=>track.onpointermove=null;move(e);
 };
 function arrange(input){
  if(!Array.isArray(input))throw Error('Missing catalog');
  return input.filter(b=>typeof b?.id==='string'&&typeof b.title==='string'&&b.title.trim()).map(b=>{
   const isbn=String(b.isbn||'').replace(/[^\dX]/g,''), known=series[isbn]||byTitle.get(norm(b.title)+'|'+norm(b.author));
   const author=String(b.author||known?.author||''),first=author.split(/,| & | and /)[0].trim();
   const last=first==='Sun Tzu'?'Sun':first.split(/\s+/).pop();
   const key=b.authorSort?norm(b.authorSort):first?norm(last)+' '+norm(first):'~~~~';
   const group=b.series||known?.name||b.setTitle||'',order=b.number??known?.pos??(Number.isInteger(b.volume)?b.volume+1:0);
   const p=photos[isbn]||(Object.hasOwn(photos,b.title)?photos[b.title]:null);
   const words=norm([b.title,b.subtitle,b.tags,b.genre,b.collection,b.language,b.translator,b.binding,author,b.publisher,b.year,isbn,isbn10(isbn),b.setISBN,b.setTitle,group,order||''].join(' '));
   return {...b,isbn,author,key,group,order,words,p,sort:group?({'Foundation':'01','Robot stories':'02','Robot novels':'03','The Complete Stories':'04',"Ender's Saga":'01','Shadow Saga':'02',"Ender's Universe":'03'}[group]||short(group)):short(b.title),height:b.heightMm?clamp(b.heightMm/230,.52,1.15):known?.h||(b.setTitle? .95 : .90+((b.title.length*29)%9)/100),tone:p?.tone||'#485664'};
  }).sort((a,b)=>Number(!a.author)-Number(!b.author)||compare(a.key,b.key)||compare(a.sort,b.sort)||a.order-b.order||compare(short(a.title),short(b.title))||compare(a.isbn,b.isbn)||compare(a.setTitle||'',b.setTitle||'')||compare(a.id,b.id));
 }
 let all=[],books=[],listing=false,focusId='',current=-1,opener=null,pending=null,cache=new Map(),warm=[],startPos=0;

 function reveal(i,focus){
  const btn=cache.get(books[i]?.id);if(!btn)return;
  if(focus)btn.focus({preventScroll:true});
  btn.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function getArt(b,k){
  if(b.images?.[k])return new URL((studio?'/api/admin/assets/':'/api/photos/')+b.images[k],endpoint).href;
  if(k!=='cover'&&k!=='spine')return '';
  return b[k==='cover'?'hasCover':'hasSpine']?endpoint+'/'+encodeURIComponent(b.id)+'/'+k+'?v='+(b.revision||0):''}
 function photo(parent,src,rect,ready){
  const img=el('img');img.draggable=false;img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
  if(rect&&[rect.x,rect.y,rect.width,rect.height].every(Number.isFinite)&&rect.width>0&&rect.height>0&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=1.002&&rect.y+rect.height<=1.002){
   Object.assign(img.style,{width:100/rect.width+'%',height:100/rect.height+'%',left:-100*rect.x/rect.width+'%',top:-100*rect.y/rect.height+'%'});
  }
  img.onload=()=>{img.classList.add('loaded');ready?.(img)};
  img.onerror=()=>img.remove();parent.append(img);
  if(!src.startsWith('data:'))img.loading='lazy';
  img.src=src;
 }
 // A crop is specific to the source photograph. Bundled and uploaded spines
 // already contain a single book, even when the previous image was a box set.
 function spineSources(b,small=false){
  const sources=[];
  function add(src,crop){
   if(!src||sources.some(s=>s.src===src))return;
   const valid=crop&&[crop.x,crop.y,crop.width,crop.height].every(Number.isFinite)&&
    crop.x>=0&&crop.y>=0&&crop.width>0&&crop.height>0&&crop.x+crop.width<=1.002&&crop.y+crop.height<=1.002;
   sources.push({src,crop:valid?crop:null});
  }
  if(small)add(getArt(b,'thumb'));
  if(b.images?.spine)add(getArt(b,'spine'));
  add(url(b.spineChoice?.url),b.spineChoice?.crop);
  add(b.p?.src);
  add(getArt(b,'spine'));
  if(!small){
   const displayed=cache.get(b.id)?.querySelector('img.loaded');
   const displayedURL=displayed?.getAttribute?.('src');
   // Reuse a successful fallback instead of retrying a broken remote URL.
   // Keep the full resolution upload ahead of its shelf thumbnail.
   const i=sources.findIndex(a=>a.src===displayedURL);
   if(i>0&&!b.images?.spine)sources.unshift(...sources.splice(i,1));
  }
  return sources;
 }
 function make(b){
  const btn=el('button','spine');btn.type='button';btn.dataset.book=b.id;
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-label',[b.title,b.author,b.publisher].filter(Boolean).join(' · '));
  btn.style.setProperty('--tone',b.tone);btn.style.setProperty('--height',b.height);
  const ratio=(b.thicknessMm/(b.heightMm||210))||Number(b.spineChoice?.ratio)||b.p?.ratio||.14;
  const width=r=>btn.style.setProperty('--width',clamp(r,.054,.31)*b.height);
  width(ratio);
  btn.append(el('span','',b.title));
  
  const sources=spineSources(b,true);
  if(sources.length){
   btn.loadPhoto=()=>{
    const load=i=>{
     const source=sources[i];if(!source)return;
     photo(btn,source.src,source.crop);
     const img=btn.querySelector('img');
     img.onerror=()=>{img.remove();load(i+1)};
    };
    load(0);
   };
   observer.observe(btn);
  }
  mark(btn,b);
  btn.title=[b.title,b.author,b.publisher].filter(Boolean).join(' · ');
  function show(){$('now').textContent=[b.title,b.author].filter(Boolean).join('  ·  ')}
  btn.onpointerenter=show;btn.onfocus=()=>{rail.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');btn.tabIndex=0;show()};btn.onblur=position;
  btn.onclick=()=>open(Number(btn.dataset.n),btn);
  return btn;
 }
 function position(){
  if(listing||!books.length)return;
  const left=rail.scrollLeft,end=rail.scrollWidth-rail.clientWidth;
  $('prev').disabled=left<1;$('next').disabled=left>=end-1;
  $('prev').hidden=$('next').hidden=end<=1;
  if(!rail.clientWidth)return;
  const rect=rail.getBoundingClientRect();
  let lo=0,hi=books.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(cache.get(books[mid].id).getBoundingClientRect().right>rect.left+10)hi=mid;else lo=mid+1}
  const b=books[lo];
  const track=rail.nextElementSibling;
  track.hidden=end<=1;
  track.firstChild.style.width=100*rail.clientWidth/rail.scrollWidth+'%';
  track.firstChild.style.left=100*left/rail.scrollWidth+'%';
  rail.classList.toggle('more-left',left>2);rail.classList.toggle('more-right',left<end-2);
  if(b)$('now').textContent=[b.author,b.group||b.title].filter(Boolean).join('  ·  ');
 }
 let frame,savePos;
 rail.onscroll=()=>{
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;position()});
  if(!search.value&&!filter.value){clearTimeout(savePos);savePos=setTimeout(()=>{if(!listing&&!search.value&&!filter.value&&!facet.value&&!sort.value)save('pos',anchor())},150)}
 };
 new ResizeObserver(position).observe(rail);
 function shift(dir){
  rail.scrollBy({left:rail.clientWidth*.82*dir,behavior:reduced.matches?'instant':'smooth'});
 }
 $('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
 rail.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
  const end=rail.scrollWidth-rail.clientWidth;
  if(e.deltaY>0?rail.scrollLeft>=end-1:rail.scrollLeft<1)return;
  e.preventDefault();rail.scrollLeft+=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?rail.clientWidth:1);
 },{passive:false});
 let drag=null,coast=0;
 function stopCoast(){cancelAnimationFrame(coast);coast=0}
 rail.addEventListener('wheel',stopCoast,{passive:true});
 rail.addEventListener('keydown',stopCoast);
 rail.addEventListener('pointerdown',stopCoast);
 function glide(v){
  let last=performance.now();
  function step(now){
   const dt=clamp(now-last,1,35);last=now;
   const before=rail.scrollLeft;
   rail.scrollLeft+=v*dt;
   v*=Math.exp(-dt/175);
   if(Math.abs(v)>.04&&before!==rail.scrollLeft)coast=requestAnimationFrame(step);
  }
  coast=requestAnimationFrame(step);
 }
 rail.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,prev:e.clientX,time:e.timeStamp,left:rail.scrollLeft};
 };
 rail.onpointermove=e=>{
  if(!drag||!(e.buttons&1))return;
  const delta=drag.x-e.clientX;
  if(!drag.active&&Math.abs(delta)<5)return;
  if(!drag.active){rail.setPointerCapture(e.pointerId);drag.active=true}
  drag.v=clamp((drag.prev-e.clientX)/Math.max(1,e.timeStamp-drag.time),-3,3);
  drag.time=e.timeStamp;drag.prev=e.clientX;
  rail.scrollLeft=drag.left+delta;
 };
 rail.onpointerleave=()=>{if(!drag?.active)drag=null;position()};
 rail.onpointercancel=()=>drag=null;
 rail.onpointerup=e=>{
  if(drag?.active&&!reduced.matches&&e.timeStamp-drag.time<70)glide(drag.v);
  drag=null;
 };
 function buildList(){
  const nodes=[];let author,section;
  books.forEach((b,i)=>{
   if(author!==b.author){author=b.author;nodes.push(el('h3','',author||'Other books'))}
   const row=el('button');row.dataset.n=i;row.style.setProperty('--tone',b.tone);
   row.append(el('i'),el('span','',b.title),el('small','',b.group&&b.order?b.group+' · '+b.order:[b.publisher,b.year].filter(Boolean).join(' · ')));
   row.dataset.book=b.id;if(b.reading)row.append(el("small","",b.reading.status));row.onclick=()=>open(i,row);nodes.push(row);
   if(studio)window.dispatchEvent(new CustomEvent('book-list-row',{detail:{b,nodes}}));
  });index.replaceChildren(...nodes);
 }
 function draw(restore=0){
  current=-1;
  const terms=norm(/^[\d\s-]{6,}x?$/i.test(search.value)?search.value.replace(/[\s-]/g,''):search.value).split(' ').filter(Boolean);
  books=all.filter(b=>matches(b)&&terms.every(t=>b.words.includes(t)));
  if(sort.value)books.sort((a,b)=>sort.value==='position'?(a.position??Infinity)-(b.position??Infinity):['title','tone'].includes(sort.value)?compare(a[sort.value],b[sort.value]):(b[sort.value]||0)-(a[sort.value]||0));
  const exact=b=>Number(norm(b.title)===norm(search.value)||!!b.isbn&&b.isbn===terms.join(''));
  if(terms.length)books.sort((a,b)=>exact(b)-exact(a));
  $('filter').textContent=filter.value||facet.value||sort.value?'Options •':'Options';
  const found=!!books.length;
  $('layout').hidden=!all.length;$('none').hidden=found;$('display').hidden=listing||!found;
  $('list').hidden=!listing||!found;
  $('count').textContent=books.length+(books.length===all.length?(books.length===1?' book':' books'):' of '+all.length+' books');

  const nodes=[];
  for(const [i,b] of books.entries()){
   let btn=cache.get(b.id);
   if(!btn){btn=make(b);cache.set(b.id,btn)}
   btn.dataset.n=i;btn.tabIndex=i===0?0:-1;
   const prev=books[i-1];
   btn.classList.toggle('separate',!!prev && (prev.key!==b.key || prev.group!==b.group));
   nodes.push(btn);
  }
  rail.replaceChildren(...nodes);restoreAt(restore);index.scrollTop=0;
  requestAnimationFrame(position);
  if(listing)buildList();
 }
 function populate(raw){
  const saved=anchor()||0,id=rail.querySelector(':focus')?.dataset.book;
  const old=books.find(b=>b.id===id);
  if(dialog.open){pending=raw;return}
  const next=arrange(raw);
  if(JSON.stringify(next)===JSON.stringify(all))return;
  const byID=new Map(next.map(b=>[b.id,b]));
  for(const b of all)if(JSON.stringify(b)!==JSON.stringify(byID.get(b.id))){
   const node=cache.get(b.id),nextBook=byID.get(b.id);
   if(node&&nextBook){
    const same=['title','author','publisher','isbn','height','tone','thicknessMm','heightMm','hasSpine','revision','images','spineChoice'].every(k=>JSON.stringify(nextBook[k])===JSON.stringify(b[k]));
    if(same){node.removeAttribute('aria-description');mark(node,nextBook);continue}
   }
   if(node)observer.unobserve(node);cache.delete(b.id);
  }
  all=next;
  const oldFacet=facet.value;
  facet.replaceChildren(new Option('All books',''));
  for(const field of ['collection','genre','language','binding','publisher','author','group']){
    const group=el('optgroup');group.label=field==='group'?'Series':field;
    for(const text of [...new Set(all.map(b=>b[field]).filter(Boolean))].sort(compare))group.append(new Option(text,JSON.stringify([field,String(text)])));
    if(group.children.length)facet.append(group);
  }
  facet.value=oldFacet;if(facet.selectedIndex<0)facet.selectedIndex=0;
  draw(saved);report();
  if(old&&cache.has(old.id))cache.get(old.id).focus({preventScroll:true});
 }
 function toggleList(){
  if(!listing){startPos=rail.scrollLeft;focusId=''}
  listing=!listing;
  const btn=$('index');btn.setAttribute('aria-pressed',String(listing));
  btn.title=listing?'Show spines':'Book list';btn.setAttribute('aria-label',btn.title);
  btn.innerHTML=listing?icons.books:icons.list;
  draw(startPos);
  if(!listing&&focusId){const pos=books.findIndex(b=>b.id===focusId);if(pos!==-1)reveal(pos,false,true)}
 }
 $('index').onclick=toggleList;
 let filtered=false,prior;
 search.oninput=filter.onchange=facet.onchange=sort.onchange=()=>{
  const active=!!(search.value||filter.value||sort.value||facet.value);
  if(!filtered&&active)prior=anchor()||read('pos',0);
  filtered=active;focusId='';draw(active?0:prior||read('pos',0));
 };
 search.onkeydown=e=>{
  if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';search.oninput();return}
  if(e.key==='Enter'&&books.length){e.preventDefault();open(0,search)}
  if(e.key==='ArrowDown'&&books.length){e.preventDefault();if(listing)index.querySelector('button').focus();else reveal(0,true)}
 };
 $('clear').onclick=$('reset').onclick=()=>{search.value=filter.value=facet.value=sort.value='';search.oninput();search.focus()};
 document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!dialog.open&&!shelf.hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,[contenteditable]')){e.preventDefault();search.focus();search.select()}
 });
 rail.onkeydown=e=>{
  if(!books.length)return;
  const dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  let n=Number(e.target.dataset.n);
  
  if(!dx&&e.key!=='Home'&&e.key!=='End')return;
  e.preventDefault();n=e.key==='Home'?0:e.key==='End'?books.length-1:clamp(n+dx,0,books.length-1);
  reveal(n,true);
 };
 function covers(b){
  const n=b.isbn,original=url(b.cover),urls=[getArt(b,'cover'),original.replace(/-M\.jpg(?=\?|$)/,'-L.jpg'),original];
  if(/^97[89]\d{10}$/.test(n)){
   urls.push('https://cdn.waterstones.com/bookjackets/large/'+n.slice(0,4)+'/'+n.slice(4,8)+'/'+n+'.jpg',
    'https://covers.openlibrary.org/b/isbn/'+n+'-L.jpg?default=false',
    'https://books.google.com/books/content?vid=ISBN'+n+'&printsec=frontcover&img=1&zoom=1');
  }
  return [...new Set(urls.filter(Boolean))];
 }
 const pager=$('foot');
 let preloadTimer;
 let renderer;
 function model(box,b){
  const label=el('div','typecover');label.append(el('span','',b.title),el('small','',b.author||b.publisher));
  box.replaceChildren(label);
  const mount=()=>{if(box.isConnected&&label.isConnected)window.mountBook(box,b,{cover:covers(b),back:[getArt(b,'back')],spine:spineSources(b)},el)};
  if(!renderer)renderer=new Promise((resolve,reject)=>{
    const script=el('script');script.src='assets/book-3d.js?v=shelf-4';script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  renderer.then(mount).catch(()=>{renderer=null;
    if(!box.isConnected)return;
    box.dispose?.();box.replaceChildren(label);
    const src=covers(b)[0];if(src)photo(label,src)});
 }
 function open(n,origin){
  if(!books.length)return;
  stopCoast();
  const before=current,first=!dialog.open;
  const active=document.activeElement,wasPaging=pager.contains?.(active);
  if(first)opener=origin||document.activeElement;
  current=(n+books.length)%books.length;
  const b=books[current],prev=books[(current+books.length-1)%books.length],next=books[(current+1)%books.length];
  if(!studio&&location.protocol!=='file:'){
   const address=new URL(location.href);
   address.searchParams.delete('entry');
   const method=first&&!address.searchParams.has('book')?'pushState':'replaceState';
   address.searchParams.set('book',key(b));address.hash='library';
   history[method]({openedBook:method==='pushState'||!!history.state?.openedBook},'',address);
  }
  const info=el('div','info'),cover=el('div','jacket'),details=$('details'),dl=el('dl');
  focusId=b.id;
  const add=(name,value)=>{if(!value)return;const dd=el('dd');dd.append(String(value));dl.append(el('dt','',name),dd);return dd};
  for(const [field,label] of Object.entries({originalYear:'First published',language:'Language',translator:'Translator',binding:'Binding',artist:'Cover artist',collection:'Collection',genre:'Genre',heightMm:'Height',widthMm:'Width',thicknessMm:'Thickness'}))if(b[field])add(label,b[field]+(field.endsWith('Mm')?' mm':''));
  if(b.isbn){
   const dd=add('ISBN',b.isbn),copy=el('button','isbn',b.isbn);
   copy.insertAdjacentHTML('beforeend',icons.copy);copy.title='Copy ISBN';copy.setAttribute('aria-label','Copy ISBN '+b.isbn);
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(b.isbn);copy.textContent='Copied';setTimeout(()=>{copy.textContent=b.isbn;copy.insertAdjacentHTML('beforeend',icons.copy)},1050)}
    catch{const selection=window.getSelection();selection.selectAllChildren(copy)}
   };dd.replaceChildren(copy);
  }
  if(isbn10(b.isbn)){
   const n=isbn10(b.isbn),copy=el('button','isbn',n);copy.title='Copy ISBN-10';
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(n);copy.textContent='Copied'}catch{prompt('ISBN-10',n)}};
   add('ISBN-10',n).replaceChildren(copy);
  }
  if(b.setTitle&&b.group!==b.setTitle)add('Set',b.setTitle);

  const links=el('div','links');
  if(b.isbn)links.append(link('https://openlibrary.org/isbn/'+encodeURIComponent(b.isbn),'Open Library'));
  if(url(b.spineChoice?.source))links.append(link(url(b.spineChoice.source),b.spineChoice.credit||'Photo source'));
  if(url(b.source))links.append(link(url(b.source),b.credit||'Source'));
  window.bookInfo({info,b,books,all,el,open,filterBy,dl,links});
  $('jacket')?.dispose?.();
  $('sheet').style.setProperty('--tone',b.tone);details.replaceChildren(cover,info);
  if(!studio||document.body.hasAttribute('data-studio-preview'))info.append(pager);
  else $('sheet').append(pager);
  pager.hidden=books.length<2;
  $('position').textContent=(current+1)+' / '+books.length;
  for(const [name,book] of [['prev-book',prev],['next-book',next]]){
   const button=$(name);button.querySelector('span').textContent=book.title;button.title=book.title;button.disabled=books.length<2;
  }
  if(first){dialog.showModal();$('close').focus({preventScroll:true})}
  else if(wasPaging&&!pager.hidden)active.focus({preventScroll:true});
  else if(!dialog.contains?.(document.activeElement))$('close').focus({preventScroll:true});
  dialog.scrollTop=0;model(cover,b);
  window.dispatchEvent(new CustomEvent('book-focus',{detail:true}));
  if(studio)window.dispatchEvent(new CustomEvent('edit-book',{detail:{info,b,cover}}));
  if(!first&&!reduced.matches&&details.animate)details.animate([{opacity:.55,transform:'translateX('+(before<current?7:-7)+'px)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'});
  clearTimeout(preloadTimer);
  if(!navigator.connection?.saveData&&!studio)preloadTimer=setTimeout(()=>{
   warm=[prev,next].map(v=>covers(v)[0]).filter(Boolean).map(src=>{const img=new Image();img.referrerPolicy='no-referrer';img.fetchPriority='low';img.src=src;return img});
  },300);
 }
 $('prev-book').onclick=()=>open(current-1);$('next-book').onclick=()=>open(current+1);
 $('close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.onkeydown=e=>{
  if(e.target.closest('input,textarea,select'))return;
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const key=e.key;
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return;
  e.preventDefault();open(key==='Home'?0:key==='End'?books.length-1:current+(key==='ArrowLeft'?-1:1));
 };
 let touch;
 $('foot').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 $('foot').addEventListener('touchend',e=>{
  if(!touch)return;
  const f=e.changedTouches[0],x=f.clientX-touch.clientX,y=f.clientY-touch.clientY;touch=null;
  if(Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.6&&books.length>1)open(current+(x<0?1:-1));
 },{passive:true});
 dialog.onclose=()=>{
  if(!studio&&location.protocol!=='file:'){
   const address=new URL(location.href);
   if(address.searchParams.has('book')){
    if(history.state?.openedBook)history.back();
    else{address.searchParams.delete('book');history.replaceState(null,'',address)}
   }
  }
  window.dispatchEvent(new CustomEvent('book-focus',{detail:false}));$('jacket')?.dispose?.();clearTimeout(preloadTimer);warm=[];$('sheet').append(pager);$('details').replaceChildren();
  if(pending){populate(pending);pending=null}

  const i=books.findIndex(b=>b.id===focusId);
  if(i>=0){
   if(listing){const t=index.querySelector('[data-n="'+i+'"]');t?.focus({preventScroll:true});t?.scrollIntoView({block:'nearest'})}
   else{reveal(i,true,true);}
  }else if(opener?.isConnected)opener.focus({preventScroll:true});else search.focus();
  opener=null;
 };
 let busy=false;
 async function refresh(){
  if(busy)return;
  busy=true;$('retry').hidden=true;
  const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),12000);
  try{
   const r=await fetch(endpoint,{credentials:'omit',signal:ac.signal,cache:'no-cache'});
   if(!r.ok)throw Error('Shelf unavailable');
   const json=await r.json();if(!Array.isArray(json?.books))throw Error('Invalid response');
   const fresh=json.books.map(({set,...b})=>b);
   populate(fresh);
   try{localStorage.setItem(cacheKey,JSON.stringify({books:fresh}))}catch{}
   $('message').textContent=fresh.length?'':'The library is empty.';
  }catch{
   $('message').textContent=all.length?'Showing the saved shelf.':'Could not load the library.';
   $('retry').hidden=false;
  }finally{busy=false;clearTimeout(timeout)}
 }
 $('retry').onclick=refresh;
 let saved;
 try{saved=JSON.parse(localStorage.getItem(cacheKey))?.books}catch{}
 window.addEventListener('sky-design',()=>{if(!$('report').hidden)report()});
 const local=location.protocol==='file:'||(!studio&&['localhost','127.0.0.1'].includes(location.hostname)&&new URL(endpoint).origin!==location.origin);
 if(studio){
  window.shelfEditor={populate,model,arrange,openId(id){if(!books.some(b=>b.id===id))$('clear').click();const n=books.findIndex(b=>b.id===id);if(n>=0)open(n)},visible:()=>books.slice()};
  return;
 }
 populate(local?fixture:Array.isArray(saved)?saved:[]);
 restoreAt(read('pos',0));
 function linked(){
  const target=new URL(location.href).searchParams.get('book');
  if(!target)return;
  const choices=all.filter(b=>b.id===target||b.isbn===target.replace(/[\s-]/g,'')||b.id==='local-'+target);
  if(!choices.length){$('message').textContent='This book is unavailable.';return}
  if(choices.length>1){filter.value=facet.value='';search.value=target;search.oninput();if(!listing)toggleList();return}
  if(!books.includes(choices[0]))$('clear').click();
  const i=books.indexOf(choices[0]);
  if(i>=0&&!dialog.open&&(!location.hash||location.hash==='#library'))open(i,search);
 }
 window.addEventListener('popstate',()=>{
  if(dialog.open&&!new URL(location.href).searchParams.has('book'))dialog.close();
  else linked();
 });
 if(local||Array.isArray(saved))queueMicrotask(linked);
 $('message').textContent=all.length?'':'Loading books…';
 if(!local){
  let checked=Date.now();
  window.addEventListener('online',refresh);
  window.addEventListener('focus',()=>{if(Date.now()-checked>15000){checked=Date.now();refresh()}});
 }
 if(!local)refresh().then(()=>{if(!dialog.open&&!search.value)restoreAt(read('pos',0));linked()});
})();

