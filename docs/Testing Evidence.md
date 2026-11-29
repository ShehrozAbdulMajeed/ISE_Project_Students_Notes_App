# Testing Evidence

**Project:** Student Notes and Deadline Management Application\
**Deliverable:** D4\
**Branch:** `integration/deliverable-4`

This document records concise evidence for the important tests performed
on the integrated D4 implementation. Results below distinguish automated
test-suite results from manual verification. A passing overall suite
does not imply that every possible scenario or every requirement has
been tested.

## Test evidence

  ---------------------------------------------------------------------------------------------------------------------------------------------
  Slice /         Test Type      Input / Condition                         Expected Result             Actual Result            Pass / Fail
  Requirement                                                                                                                   
  --------------- -------------- ----------------------------------------- --------------------------- ------------------------ ---------------
  Backend build   Automated      Run `npm run build` from the repository   Frontend and backend        Frontend build completed **Pass**
  and TypeScript  build          root                                      compile/build without       and backend TypeScript   
  compilation                                                              errors                      compilation succeeded    

  Deadline        Automated      Run `npm test` from the repository root;  Deadline API behaviours and 34 integration tests     **Pass**
  retrieval,      integration    backend integration suite                 relevant                    passed, 0 failed. The    
  creation,       tests                                                    validation/authentication   suite includes the       
  editing,                                                                 conditions behave as        deadline integration     
  deletion and                                                             expected                    tests                    
  completion                                                                                                                    
  (S04--S08)                                                                                                                    

  Deadline and    Automated unit Run                                       Unit tests for deadline     49 unit tests passed     **Pass**
  reminder        tests          `npm run test:unit --workspace=backend`   repository/validation and   across 6 test files      
  supporting                                                               related logic pass                                   
  logic                                                                                                                         

  Reminder        Automated      Run the backend integration suite,        Reminder scheduling follows Reminder integration     **Pass**
  scheduling      integration    including reminder scheduling cases       the configured deadline     tests passed as part of  
  (S17)           tests                                                    rules and invalid/past      the 34-test integration  
                                                                           scheduling is handled       suite                    

  Browser push    Manual         Log in, enable browser notifications,     The browser receives and    The user confirmed that  **Pass**
  notifications   end-to-end     subscribe the browser, and trigger a test displays the reminder       the reminder             
  (S18)           test           reminder                                  notification                notification appeared in 
                                                                                                       the browser during live  
                                                                                                       testing                  

  Folder          Automated unit Folder service tests; create/search       Folders can be created and  Folder service unit      **Pass ---
  creation,       tests and      folders in the application                relevant folder search      tests passed; folder     automated unit
  nesting and     manual feature                                           results are returned        creation/search          tests; manual
  search          verification                                                                         functionality was        coverage not
  (S13/S16)                                                                                            integrated. No separate  separately
                                                                                                       final manual test        recorded**
                                                                                                       transcript is retained   
                                                                                                       here                     

  File validation Automated unit Test supported file signatures/types,     Supported file types are    File validation unit     **Pass**
                  tests          including PDF, image, Office ZIP-based    accepted and invalid        tests passed as part of  
                                 files and text validation                 signatures/types are        the 49-test unit suite   
                                                                           rejected                                             

  S3 file upload  Manual         Upload a supported file and retrieve it   File is stored privately    Real S3 upload and       **Pass**
  and download    integration    from the private S3-backed storage flow   and can be downloaded by an download were confirmed  
  (S14/S15)       verification                                             authorized user             during integration       
                                                                                                       testing                  

  Per-user        Automated unit Exercise quota accounting and storage     Usage is accounted for per  Quota service unit tests **Pass --- unit
  storage quota   tests and      reservation logic                         user; uploads exceeding the passed; quota            tests; separate
  (500 MiB)       integration                                              quota are blocked           reservation/accounting   manual
                  verification                                                                         was integrated. No       over-quota
                                                                                                       separate final           result not
                                                                                                       over-quota manual test   recorded**
                                                                                                       transcript is retained   
                                                                                                       here                     

  Trash, restore  Manual and     Move a file to Trash, restore it, and     Restore returns the file;   Trash, restore,          **Pass**
  and permanent   automated      test permanent deletion/retention         permanent deletion removes  seven-day purge and      
  deletion        verification   behaviour                                 it; scheduled purge handles permanent deletion were  
                                                                           expired Trash items         tested during D4         
                                                                                                       integration              

  Google          Integration /  Connect Google Classroom and run          Imported assignment title,  OAuth connection,        **Not
  Classroom       feature        assignment import/synchronization         due date and course         assignment import and    independently
  connection and  verification                                             information are reflected   daily sync were          evidenced in
  assignment                                                               in the application          implemented and          this log**
  import/sync                                                                                          integrated. A final      
                                                                                                       repeatable test          
                                                                                                       result/count is not      
                                                                                                       recorded in the retained 
                                                                                                       test summary             

  Git whitespace  Automated      Run `git diff --check` before committing  No whitespace errors are    No whitespace errors     **Pass**
  / patch         repository                                               reported                    were reported; only      
  validation      check                                                                                line-ending conversion   
                                                                                                       warnings appeared        
  ---------------------------------------------------------------------------------------------------------------------------------------------

## Test commands

Run from the repository root:

``` powershell
npm run build
npm run test:unit --workspace=backend
npm test
git diff --check
```

The root `npm test` command runs the backend integration test suite. The
unit tests are run separately using the workspace command shown above.

## AI use in testing and human responsibility

AI assistance was used during development to help reason about test
scenarios, implementation behaviour, and debugging. AI-generated
suggestions or code were treated as proposals, not as proof that a
requirement worked.

The team remained responsible for: - reviewing whether proposed tests
matched the actual requirements and acceptance conditions; - running the
test commands against the integrated project; - checking the reported
test output rather than relying on AI-generated claims; - manually
verifying important end-to-end behaviour, including the live browser
push notification and S3 file-storage flow; and - recording limitations
where a distinct final test result or transcript was not retained.

The final recorded automated results are **49/49 unit tests passed** and
**34/34 integration tests passed**, with successful frontend/backend
builds. These results apply to the tests present in the repository at
the time they were run; they do not establish that every requirement or
edge case has exhaustive coverage.

## Evidence limitations

-   Historical slice evidence under `docs/Evidence/` contains additional
    planning, decisions, work logs and selected screenshots. Some
    historical test counts differ because they were recorded before
    final integration; the final integrated counts above take precedence
    for the final test run.
-   Some features were confirmed during integration without a separately
    retained, repeatable test transcript. Those cases are identified in
    the table rather than being presented as fully evidenced.
-   This document should be updated if the team performs additional
    tests and retains their exact inputs, outputs, screenshots or logs.
