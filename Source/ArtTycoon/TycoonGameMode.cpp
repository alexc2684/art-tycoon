#include "TycoonGameMode.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/GameViewportClient.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Engine/World.h"
#include "ImageUtils.h"
#include "UnrealClient.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "SWebBrowser.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/SOverlay.h"

namespace
{
    FString GalleryFile(const FString& Leaf)
    {
        return FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir() / TEXT("Gallery") / Leaf);
    }
}

void UArtTourBridge::Visit(const FString& Request)
{
    if (auto* Owner = Cast<ATycoonController>(GetOuter()))
        Owner->Title(FText::FromString(Request));
}

ATycoonGameMode::ATycoonGameMode()
{
    DefaultPawnClass = nullptr;
    PlayerControllerClass = ATycoonController::StaticClass();
    HUDClass = nullptr;
    bStartPlayersAsSpectators = false;
}

ATycoonController::ATycoonController()
{
    bAutoManageActiveCameraTarget = false;
    Cube = ConstructorHelpers::FObjectFinder<UStaticMesh>(TEXT("/Engine/BasicShapes/Cube.Cube")).Object;
    Plane = ConstructorHelpers::FObjectFinder<UStaticMesh>(TEXT("/Engine/BasicShapes/Plane.Plane")).Object;
    Ink = ConstructorHelpers::FObjectFinder<UMaterialInterface>(TEXT("/Engine/EngineMaterials/Widget3DPassThrough_Opaque.Widget3DPassThrough_Opaque")).Object;
}

void ATycoonController::BeginPlay()
{
    Super::BeginPlay();
    if (!IsLocalController() || !GetWorld()->GetGameViewport()) return;
    auto* Viewport = GetWorld()->GetGameViewport();
#if !UE_BUILD_SHIPPING
    if (FParse::Param(FCommandLine::Get(),TEXT("ATSmoke")))
    {
        Stage=0;
        TestStart=FPlatformTime::Seconds();
    }
#endif
    FString Path = GalleryFile(TEXT("index.html"));
    Path.ReplaceInline(TEXT("%"), TEXT("%25"));
    Path.ReplaceInline(TEXT(" "), TEXT("%20"));
    Path.ReplaceInline(TEXT("#"), TEXT("%23"));
    if (!Path.StartsWith(TEXT("/"))) Path = TEXT("/") + Path;
    SAssignNew(Browser, SWebBrowser)
        .InitialURL(TEXT("file://") + Path + TEXT("?unreal=1"))
        .ShowControls(false).ShowAddressBar(false).BrowserFrameRate(60)
        .OnTitleChanged_UObject(this, &ATycoonController::Title);
    TourBridge = NewObject<UArtTourBridge>(this);
    Browser->BindUObject(TEXT("orchard"),TourBridge,true);
    Viewport->AddViewportWidgetContent(Browser.ToSharedRef(), 20);
    bShowMouseCursor = true;
    FInputModeGameAndUI Mode;
    Mode.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock).SetHideCursorDuringCapture(false);
    if (PlayerInput) SetInputMode(Mode);
    UE_LOG(LogTemp, Display, TEXT("Art Tycoon | Gallery loaded from %s"), *Path);
}

void ATycoonController::Title(const FText& Text)
{
    const FString Value = Text.ToString();
    if (Value == TEXT("ART_READY")) { UE_LOG(LogTemp, Display, TEXT("Art Tycoon | UI ready")); return; }
    if (!Value.StartsWith(TEXT("AT_TOUR|")) || bVisiting || !Browser.IsValid()) return;
    TArray<FString> Args;
    Value.ParseIntoArray(Args,TEXT("|"),false);
    if (Args.Num()!=7) return;
    if (!Eye) BuildGallery();
    for(int32 I=0; I<Prints.Num(); ++I)
    {
        const int32 ID = FCString::Atoi(*Args[I+1]);
        const bool bHasWork = ID >= 0 && ID < 96;
        if (auto* Surface = Cast<UStaticMeshComponent>(Prints[I]->GetOuter()))
            Surface->SetVisibility(bHasWork);
        if (!bHasWork) continue;
        if (UTexture2D* Picture = FImageUtils::ImportFileAsTexture2D(GalleryFile(FString::Printf(TEXT("art/w%d.jpg"),ID))))
            Prints[I]->SetTextureParameterValue(TEXT("SlateUI"),Picture);
    }
    const int32 Flags = FCString::Atoi(*Args[6]);
    for(int32 I=0; I<Extras.Num(); ++I) Extras[I]->SetVisibility((Flags & (1 << (I/3))) != 0);
    Stop=0;
    bVisiting=true;
    Browser->SetVisibility(EVisibility::Collapsed);
    TourBar->SetVisibility(EVisibility::Visible);
    SetViewTarget(Eye);
    UE_LOG(LogTemp, Display, TEXT("Art Tycoon | Native gallery %s"), *Value);
}

void ATycoonController::Move(int32 Delta)
{
    Stop = (Stop+Delta+Views.Num())%Views.Num();
}

void ATycoonController::ReturnToDesk()
{
    bVisiting=false;
    TourBar->SetVisibility(EVisibility::Collapsed);
    Browser->SetVisibility(EVisibility::Visible);
    Browser->ExecuteJavascript(TEXT("window.returnFromTour()"));
}

void ATycoonController::Tick(float Seconds)
{
    Super::Tick(Seconds);
#if !UE_BUILD_SHIPPING
    if (Stage >= 0 && Browser)
    {
        const double Elapsed=FPlatformTime::Seconds()-TestStart;
        if(Stage==0 && Elapsed>10)
        {
            UE_LOG(LogTemp, Display, TEXT("ATQA | Browser %s %s"), *Browser->GetTitleText().ToString(), *Browser->GetUrl());
            Browser->ExecuteJavascript(TEXT("if(typeof act==='function'){storageKey='at-qa';act('start');act('autopick');act('hang');act('door')}"));
            Stage++;
        }
        else if (Stage==1 && Elapsed>14)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("Desk.png"),true,false);
            Stage++;
        }
        else if (Stage==2 && Elapsed>17)
        {
            Browser->ExecuteJavascript(TEXT("act('tour')"));Stage++;
        }
        else if (Stage==3 && Elapsed>24)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("Tour.png"),true,false);
            UE_LOG(LogTemp,Display,TEXT("ATQA | tour=%d"),int32(bVisiting));
            Stage++;
        }
        else if(Stage==4 && Elapsed>27){if(bVisiting)Move(2);Stage++;}
        else if(Stage==5 && Elapsed>30)
        {
            FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir()/TEXT("Print.png"),true,false);Stage++;
        }
        else if(Stage==6 && Elapsed>32){if(bVisiting)ReturnToDesk();Stage++;}
        else if(Elapsed>35){FPlatformMisc::RequestExit(false);}
    }
#endif
    if(!bVisiting || !Eye) return;
    if(WasInputKeyJustPressed(EKeys::Left)) Move(-1);
    if(WasInputKeyJustPressed(EKeys::Right)) Move(1);
    if(WasInputKeyJustPressed(EKeys::Tab)) ReturnToDesk();
    const FVector Position = FMath::VInterpTo(Eye->GetActorLocation(),Views[Stop],Seconds,3.6f);
    const FRotator Aim = (Targets[Stop]-Views[Stop]).Rotation();
    Eye->SetActorLocationAndRotation(Position,FMath::RInterpTo(Eye->GetActorRotation(),Aim,Seconds,4.f));
}

void ATycoonController::EndPlay(const EEndPlayReason::Type Reason)
{
    if(auto* Viewport=GetWorld()->GetGameViewport())
    {
        if (Browser) Viewport->RemoveViewportWidgetContent(Browser.ToSharedRef());
        if (TourBar) Viewport->RemoveViewportWidgetContent(TourBar.ToSharedRef());
    }
    Browser.Reset();
    TourBar.Reset();
    Super::EndPlay(Reason);
}

void ATycoonController::BuildGallery()
{
    Eye=GetWorld()->SpawnActor<ACameraActor>();
    Eye->GetCameraComponent()->bConstrainAspectRatio=false;
    Eye->GetCameraComponent()->FieldOfView=77.f;
    Views.Add(FVector(-490,0,174)); Targets.Add(FVector(430,0,152));
    Eye->SetActorLocationAndRotation(Views[0], (Targets[0]-Views[0]).Rotation());
    AActor* Room = GetWorld()->SpawnActor<AActor>();
    auto* Base=NewObject<USceneComponent>(Room);
    Room->SetRootComponent(Base);
    Base->RegisterComponent();
    auto Part = [&](FVector P,FVector Size,const TCHAR* Hex,FRotator Angle=FRotator::ZeroRotator,bool bPrint=false)
    {
        auto* Block=NewObject<UStaticMeshComponent>(Room);
        Block->SetupAttachment(Base);
        Block->SetStaticMesh(bPrint?Plane:Cube);
        Block->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Block->SetRelativeTransform(FTransform(Angle,P,Size/100.));
        auto* Paint=UMaterialInstanceDynamic::Create(Ink,Block);
        Paint->SetVectorParameterValue(TEXT("TintColorAndOpacity"),FLinearColor::FromSRGBColor(FColor::FromHex(Hex)));
        Block->SetMaterial(0,Paint);
        Block->RegisterComponent();
        if(bPrint) Prints.Add(Paint);
        return Block;
    };
    Part({0,0,-10},{1200,1100,19},TEXT("80614B"));
    const TCHAR* Wood[]={TEXT("C3916F"),TEXT("B98A6B"),TEXT("C49973"),TEXT("C09371"),TEXT("B68864")};
    for (int I=0; I<44; ++I)
    {
        const double Y=-537.5+25*I;
        const int Cut=(I*157)%520-260;
        Part({(Cut-600.)/2.,Y,-1},{599.+Cut,24.1,2},Wood[I%5]);
        Part({(Cut+600.)/2.,Y,-1},{599.-Cut,24.1,2},Wood[(I+3)%5]);
    }
    Part({0,0,391},{1200,1100,22},TEXT("E4D8BF"));
    Part({610,0,190},{20,1100,380},TEXT("FFF7E6"));
    Part({-610,0,190},{20,1100,380},TEXT("E7DDCC"));
    for(int S : {-1,1})
    {
        Part({0,S*560.,190},{1200,20,380},S<0?TEXT("D3D2C8"):TEXT("EBE0CB"));
        Part({0,S*547.,8},{1200,6,16},TEXT("ABA08A"));
        Part({0,S*365.,367},{1200,6,5},TEXT("282F32"));
        Part({-388,S*547.,180},{340,4,294},TEXT("7DA8AE"));
        for(int J=0;J<6;J++)
        {
            const double H=66+((J*37+19*S+60)%112);
            Part({-528.+J*56,S*544.,35+H*.5},{56,2,H},J%2?TEXT("537477"):TEXT("406061"));
        }
        for(int J=0;J<5;J++)
            Part({-558.+J*85,S*540.,180},{6,7,303},TEXT("152B2A"));
        for(int J=0;J<4;J++)
            Part({-388,S*540.,32.+J*99},{350,7,6},TEXT("152B2A"));
        for(int J=0;J<5;J++)
        {
            Part({-480.+240*J,S*365.,350},{6,6,33},TEXT("252E2B"));
            Part({-480.+240*J,S*365.,336},{16,20,22},TEXT("364443"),FRotator(0,0,S*35.));
        }
    }
    Part({597,0,8},{6,1100,16},TEXT("BCAF96"));
    Part({380,0,368},{6,1100,5},TEXT("24332E"));
    for(int J=-1;J<2;J++) Part({380,J*310.,347},{22,18,37},TEXT("27332C"),FRotator(28,0,0));
    for(int J=0;J<5;J++)
    {
        const bool Front=J>=1 && J<=3;
        const double Side=J==0?-1.:1.;
        const FVector C=Front?FVector(593,(J-2)*315.,167):FVector(190,Side*543,167);
        const FVector N=Front?FVector(-1,0,0):FVector(0,-Side,0);
        const FVector R=FVector::CrossProduct(N,FVector::UpVector);
        const FRotator F=R.Rotation();
        Part(C-R*3-FVector(0,0,5)-N*4,{182,4,182},TEXT("AD9E88"),F);
        Part(C,{181,7,181},TEXT("202724"),F);
        Part(C+N*4,{171,1,171},TEXT("FFFCF4"),F);
        Part(C+N*5,{153,153,1},TEXT("FFFFFF"),FRotator(0,F.Yaw,90),true);
        Part(C+R*112-FVector(0,0,70),{26,3,13},TEXT("FFFFFB"),F);
        for(int I=0; I<3; I++) Part(C+R*111-FVector(0,0,67+I*3)+N*2,{16.-I*2,1,1},TEXT("584D3A"),F);
        Views.Add(C+N*245); Targets.Add(C);
    }
    Extras.Add(Part({-30,0,43},{65,228,12},TEXT("673E2F")));
    for(int S : {-1,1}) Extras.Add(Part({-30,S*93.,20},{52,8,40},TEXT("2E3731")));
    Extras.Add(Part({440,-465,30},{65,65,60},TEXT("BF593B")));
    Extras.Add(Part({440,-465,96},{13,13,76},TEXT("344E3D")));
    Extras.Add(Part({440,-465,149},{84,85,104},TEXT("315E46"),FRotator(17,22,7)));
    Extras.Add(Part({-248,320,49},{95,196,98},TEXT("18605A")));
    Extras.Add(Part({-248,320,102},{100,201,8},TEXT("D7A66A")));
    Extras.Add(Part({-248,351,114},{42,58,16},TEXT("DE532C")));
    Extras.Add(Part({375,452,53},{74,74,106},TEXT("FAF5E6")));
    Extras.Add(Part({375,452,145},{58,40,58},TEXT("204794"),FRotator(45,18,0)));
    Extras.Add(Part({375,452,193},{48,39,43},TEXT("EF5025"),FRotator(-25,22,15)));
    TourBar=SNew(SOverlay)
    + SOverlay::Slot().VAlign(VAlign_Bottom).HAlign(HAlign_Center).Padding(24)
    [
        SNew(SBorder).Padding(8)
        [
            SNew(SHorizontalBox)
            + SHorizontalBox::Slot().AutoWidth()[SNew(SButton).ContentPadding(FMargin(20,10)).Text(FText::FromString(TEXT("Previous"))).OnClicked_Lambda([this](){ Move(-1); return FReply::Handled(); })]
            + SHorizontalBox::Slot().AutoWidth()[SNew(SButton).ContentPadding(FMargin(20,10)).Text(FText::FromString(TEXT("Back to gallery desk"))).OnClicked_Lambda([this](){ ReturnToDesk(); return FReply::Handled(); })]
            + SHorizontalBox::Slot().AutoWidth()[SNew(SButton).ContentPadding(FMargin(20,10)).Text(FText::FromString(TEXT("Next"))).OnClicked_Lambda([this](){ Move(1); return FReply::Handled(); })]
        ]
    ];
    GetWorld()->GetGameViewport()->AddViewportWidgetContent(TourBar.ToSharedRef(),30);
}
