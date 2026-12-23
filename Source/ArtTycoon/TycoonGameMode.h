#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/PlayerController.h"
#include "TycoonGameMode.generated.h"

class SWebBrowser;
class ACameraActor;
class UMaterialInstanceDynamic;

UCLASS()
class UArtTourBridge : public UObject
{
    GENERATED_BODY()
public:
    UFUNCTION()
    void Visit(const FString& Request);
};

UCLASS()
class ATycoonGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ATycoonGameMode();
};

UCLASS()
class ATycoonController : public APlayerController
{
    GENERATED_BODY()
public:
    ATycoonController();
    virtual void BeginPlay() override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
    virtual void Tick(float Seconds) override;
private:
    friend class UArtTourBridge;
    UPROPERTY() TObjectPtr<UArtTourBridge> TourBridge;
    TSharedPtr<SWebBrowser> Browser;
    TSharedPtr<SWidget> TourBar;
    UPROPERTY() TObjectPtr<UStaticMesh> Cube;
    UPROPERTY() TObjectPtr<UStaticMesh> Plane;
    UPROPERTY() TObjectPtr<UMaterialInterface> Ink;
    UPROPERTY() TObjectPtr<ACameraActor> Eye;
    UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Prints;
    UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Extras;
    TArray<FVector> Views, Targets;
    bool bVisiting = false;
    double TestStart = 0;
    int32 Stage = -1;
    int32 Stop = 0;
    void Title(const FText& Text);
    void BuildGallery();
    void ReturnToDesk();
    void Move(int32 Delta);
};
